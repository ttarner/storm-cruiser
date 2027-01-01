# Versions, apps and releases

## The version

`year.month.day-commit`, for example `2027.01.31-1a2b3c4`: the day of the commit in UTC, and its first seven letters. It stands at the foot of the settings and at the end of the log in the harbour. Nobody writes it by hand.

| Where | Who writes it |
| --- | --- |
| The website | GitHub Pages fills in `version.txt` when it builds the site. The day is that of the build |
| The apps | `app/prepare.js`, from the commit |
| A copy of the files on a computer | Nobody, so no version is shown |

Stores and phones want numbers that grow. Android gets the minutes since 2026 as its version code, iOS the date as `2027.1.31` and the build as `20270131.minute`.

## A release

Each push to `main` that changes the game or the apps starts `.github/workflows/release.yml`. It can also be started by hand, under Actions, Release, Run workflow. It builds the APK and the IPA, starts both in a simulator, and makes a [GitHub release](https://github.com/ttarner/storm-cruiser/releases) named after the version. If an app does not start, there is no release. The simulators have no graphics card that WebGPU accepts, and Safari fails on them too, so there the game only shows its title and says that it cannot draw. Whether the sea is drawn has to be seen on a phone. Changes to documents and tools make none, so the website can be a few commits ahead of the newest one.

At busy times GitHub has no Mac free and cancels the IPA after 15 minutes in the queue. The release then comes out with the APK alone and says so. Open the run under Actions and choose Re-run failed jobs, and the IPA is added to the same release.

## The apps

The game has no build step and keeps none. `app/` only puts it in a window of its own, with [Capacitor](https://capacitorjs.com). `app/prepare.js web` copies the game and its 3D engine to `app/www`, so an app never needs a connection. The projects for Android and iOS are made anew in each build and are not kept here; what differs from Capacitor's own template is in `app/prepare.js`, which stops when the template no longer fits.

| | Android | iOS |
| --- | --- | --- |
| Oldest system | 12, with Android System WebView 121 | 26 |
| Why | The first with WebGPU | The first with WebGPU |
| Back button or gesture | Does what Escape does, leaves from the main menu | None |

When three.js gets a new version in `index.html`, give `app/package.json` the same one. The build stops if they differ.

With Node 24: `cd app && npm ci && npm run android` or `npm run ios`, then open the project in Android Studio or Xcode.

## Signing

**Android.** Without a key of its own, each build is signed with a throwaway one. It installs, but not over an older version: the old one has to be removed first, and its harbour and log go with it. To give the game its own key, once, on your own computer:

```bash
keytool -genkeypair -keystore storm-cruiser.keystore -alias storm-cruiser -keyalg RSA -keysize 4096 -validity 10000
```

Add three secrets in the repository's settings, under Secrets and variables, Actions:

| Secret | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | What `base64 < storm-cruiser.keystore` prints |
| `ANDROID_KEYSTORE_PASSWORD` | The password you chose |
| `ANDROID_KEY_ALIAS` | `storm-cruiser` |

Keep the file and the password in a safe place. They can never be replaced: who loses them cannot update the app. Never commit them.

**iOS.** Apple only lets members of its paid developer programme sign apps for others, so the IPA is unsigned. A sideloading tool can sign it with an Apple account; with a free one it lasts seven days. With a membership, signing and TestFlight can be added to the workflow.
