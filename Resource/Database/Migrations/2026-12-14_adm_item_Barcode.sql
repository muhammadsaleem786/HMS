-- Adds a barcode to inventory items (Items > Add/Edit item).
-- Run on every database BEFORE deploying the API build that maps adm_item.Barcode,
-- otherwise every item query fails with "Invalid column name 'Barcode'".
-- Safe to run more than once.

IF COL_LENGTH('dbo.adm_item', 'Barcode') IS NULL
BEGIN
    ALTER TABLE dbo.adm_item ADD Barcode NVARCHAR(64) NULL;
END
GO

-- Fast lookup for scanning (and the per-clinic duplicate check on save).
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_adm_item_CompanyId_Barcode' AND object_id = OBJECT_ID('dbo.adm_item'))
BEGIN
    CREATE INDEX IX_adm_item_CompanyId_Barcode ON dbo.adm_item (CompanyId, Barcode) WHERE Barcode IS NOT NULL;
END
GO
