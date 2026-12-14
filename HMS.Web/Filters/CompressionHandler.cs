using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;

namespace HMS.Web.API.Filters
{
    /// <summary>
    /// Gzip/deflate-compresses API responses when the client accepts it.
    /// JSON list payloads shrink by roughly 80-90%, which is most of the
    /// transfer time on slow clinic connections. Done here rather than in IIS
    /// because IIS dynamic compression is not installed or configured on every
    /// host, and its httpCompression section is locked at server level.
    /// </summary>
    public class CompressionHandler : DelegatingHandler
    {
        // Smaller bodies are not worth the CPU or the extra header.
        private const long MinimumSizeBytes = 1024;

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var response = await base.SendAsync(request, cancellationToken);

            if (response == null || response.Content == null || !IsCompressible(response))
                return response;

            var encoding = request.Headers.AcceptEncoding
                .Where(e => e.Quality == null || e.Quality > 0)
                .Select(e => e.Value.ToLowerInvariant())
                .FirstOrDefault(v => v == "gzip" || v == "deflate");

            if (encoding == null)
                return response;

            var length = response.Content.Headers.ContentLength;
            if (length.HasValue && length.Value < MinimumSizeBytes)
                return response;

            response.Content = new CompressedContent(response.Content, encoding);
            return response;
        }

        private static bool IsCompressible(HttpResponseMessage response)
        {
            if (response.StatusCode == HttpStatusCode.NoContent || response.StatusCode == HttpStatusCode.NotModified)
                return false;

            // Already encoded (or a pass-through stream that set its own encoding).
            if (response.Content.Headers.ContentEncoding.Any())
                return false;

            var mediaType = response.Content.Headers.ContentType?.MediaType;
            if (mediaType == null)
                return false;

            // Text-like payloads only: images, PDFs, Excel and zip files are
            // already compressed, and file downloads stream large bodies.
            return mediaType.StartsWith("text/")
                || mediaType == "application/json"
                || mediaType == "application/javascript"
                || mediaType == "application/xml";
        }

        private sealed class CompressedContent : HttpContent
        {
            private readonly HttpContent _original;
            private readonly string _encoding;

            public CompressedContent(HttpContent original, string encoding)
            {
                _original = original;
                _encoding = encoding;

                foreach (var header in original.Headers)
                {
                    // Length changes after compression; let it be chunked.
                    if (header.Key == "Content-Length")
                        continue;
                    Headers.TryAddWithoutValidation(header.Key, header.Value);
                }
                Headers.ContentEncoding.Add(encoding);
            }

            protected override bool TryComputeLength(out long length)
            {
                length = -1;
                return false;
            }

            protected override async Task SerializeToStreamAsync(Stream stream, TransportContext context)
            {
                using (Stream compressor = _encoding == "gzip"
                    ? (Stream)new GZipStream(stream, CompressionLevel.Fastest, leaveOpen: true)
                    : new DeflateStream(stream, CompressionLevel.Fastest, leaveOpen: true))
                {
                    await _original.CopyToAsync(compressor);
                }
            }

            protected override void Dispose(bool disposing)
            {
                if (disposing)
                    _original.Dispose();
                base.Dispose(disposing);
            }
        }
    }
}
