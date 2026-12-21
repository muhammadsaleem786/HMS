# EasyHMS mobile app

The website in `HMS.Web.UI` packed as an Android app with [Capacitor](https://capacitorjs.com). The screens are not
written again: change them in `HMS.Web.UI`, then copy them here with `npm run sync`.

## First time on a computer
1. Install the newest Android Studio (it brings Java and the Android SDK).
2. Install both Node versions: `nvm install 24` and `nvm install 8.9.4`.
3. `cd HMS.Web.UI`, then `nvm use 8.9.4` and `npm install`.
4. `cd HMS.Mobile`, then `nvm use 24` and `npm install`.

## Build and run
1. `npm run sync` in `HMS.Mobile` (takes several minutes; `npm run sync:quick` skips the website build).
2. Open the folder `HMS.Mobile/android` in Android Studio, choose a phone and press Run.

`www` and the copy inside `android` are made by the script. Do not change them by hand.

## Server address
`server.json` holds the addresses the app talks to. They must be public `https` addresses: a phone cannot reach the
`localhost` of a computer. Run `npm run sync` after a change.

## Good to know
- The app id `com.easyhms.app` can never change after the first release on Google Play.
- The signing key (`.jks` / `.keystore`) must never be in Git. Keep a safe copy: updates need the same key.
- The text editor (CKEditor) still loads from the internet.
