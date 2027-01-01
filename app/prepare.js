// Turns the game into an app. See docs/release.md.
//   node prepare.js web        the game with its 3D engine in www/, nothing left to fetch
//   node prepare.js android    name, version, icon, back button and signature in the project that "cap add android" made
//   node prepare.js ios        name, version, icon and the oldest system in the project that "cap add ios" made
//   node prepare.js version    prints the version of the last commit, 2027.01.31-1a2b3c4
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), here = (...p) => path.join(__dirname, ...p), git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', env: { ...process.env, TZ: 'UTC' } }).trim();
const [day, sha, at] = git('log', '-1', '--abbrev=40', '--date=format-local:%Y.%m.%d', '--format=%cd %H %ct').split(' '), version = `${day}-${sha.slice(0, 7)}`;
// the stores' own numbers may only hold digits and must grow: the minutes since 2026 on Android, the date and minute on iOS
const minutes = Math.floor(at / 60 - Date.UTC(2026, 0, 1) / 6e4), short = day.split('.').map(Number).join('.'), t = new Date(at * 1000), clock = t.getUTCHours() * 60 + t.getUTCMinutes();
const read = f => fs.readFileSync(f, 'utf8'), write = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
// a line that is no longer there means the template has changed: stop instead of building something half done
const change = (f, ...pairs) => { let s = read(f); for (const [a, b] of pairs) { const n = s.replace(a, b); if (n === s) throw new Error(`${path.relative(root, f)} has no ${a}`); s = n; } write(f, s); };
const files = (dir, out = []) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) e.isDirectory() ? files(path.join(dir, e.name), out) : out.push(path.join(dir, e.name)); return out; };

const run = {
  version() { console.log(version); },
  web() {
    const www = here('www'), cdn = 'https://cdn.jsdelivr.net/npm/three@', three = here('node_modules/three'), want = JSON.parse(read(path.join(three, 'package.json'))).version;
    fs.rmSync(www, { recursive: true, force: true }); for (const d of ['game', 'icons', 'licences']) fs.cpSync(path.join(root, d), path.join(www, d), { recursive: true });
    for (const f of ['LICENSE', 'CREDITS.md', 'manifest.webmanifest']) fs.cpSync(path.join(root, f), path.join(www, f));
    const page = read(path.join(root, 'index.html')), mine = page.replaceAll(`${cdn}${want}/`, './three/'); if (mine === page || mine.includes('cdn.jsdelivr.net')) throw new Error(`index.html does not use three ${want} everywhere, so app/package.json needs the same version`);
    write(path.join(www, 'index.html'), mine); write(path.join(www, 'version.txt'), version + '\n');
    // the engine, and what it asks for in turn
    const todo = ['build/three.webgpu.js', 'build/three.tsl.js', ...files(path.join(www, 'game')).concat(path.join(www, 'index.html')).flatMap(f => [...read(f).matchAll(/['"]three\/addons\/([\w./-]+\.js)['"]/g)].map(m => 'examples/jsm/' + m[1]))], done = new Set();
    for (let f; f = todo.pop();) { if (done.has(f)) continue; done.add(f); const s = read(path.join(three, f)); write(path.join(www, 'three', f), s); for (const m of s.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) todo.push(path.posix.join(path.posix.dirname(f), m[1])); }
    fs.cpSync(path.join(three, 'LICENSE'), path.join(www, 'three/LICENSE'));
    console.log(`${version}: ${files(www).length} files, ${done.size} of them the engine, ${(files(www).reduce((n, f) => n + fs.statSync(f).size, 0) / 1e6).toFixed(1)} MB`);
  },
  android() {
    const app = here('android/app'), res = path.join(app, 'src/main/res'), id = 'io/github/ttarner/stormcruiser';
    write(path.join(app, 'src/main/java', id, 'MainActivity.java'), read(here('MainActivity.java')));
    change(here('android/variables.gradle'), [/minSdkVersion = \d+/, 'minSdkVersion = 31']);                 // WebGPU needs Android 12
    change(path.join(app, 'build.gradle'), [/versionCode \d+/, `versionCode ${minutes}`], [/versionName "[^"]*"/, `versionName "${version}"`],
      [/ {4}buildTypes \{\s+release \{/, `    def own = System.getenv("ANDROID_KEYSTORE")
    signingConfigs {
        if (own) release { storeFile file(own); storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD"); keyAlias System.getenv("ANDROID_KEY_ALIAS"); keyPassword System.getenv("ANDROID_KEYSTORE_PASSWORD") }
    }
    buildTypes {
        release {
            signingConfig own ? signingConfigs.release : signingConfigs.debug`]);
    change(path.join(app, 'src/main/AndroidManifest.xml'), ['<application', '<application\n        android:appCategory="game"'], ['    <!-- Permissions -->', '    <!-- Permissions -->\n    <uses-permission android:name="android.permission.VIBRATE" />']);
    // our icon and no logo of somebody else while it opens
    for (const f of files(res)) if (/splash\.png$|ic_launcher/.test(f)) fs.rmSync(f);
    const icon = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/deep" />\n    <foreground android:drawable="@drawable/icon" />\n</adaptive-icon>\n';
    for (const n of ['ic_launcher', 'ic_launcher_round']) write(path.join(res, `mipmap-anydpi/${n}.xml`), icon);
    fs.mkdirSync(path.join(res, 'drawable-nodpi'), { recursive: true }); fs.cpSync(here('art/android.png'), path.join(res, 'drawable-nodpi/icon.png'));
    write(path.join(res, 'values/deep.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="deep">#06141a</color></resources>\n');
    change(path.join(res, 'values/styles.xml'), ['<item name="android:background">@drawable/splash</item>', '<item name="windowSplashScreenBackground">@color/deep</item>\n        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>'],
      ['<item name="windowNoTitle">true</item>', '<item name="windowNoTitle">true</item>\n        <item name="android:windowBackground">@color/deep</item>']);
    console.log(`Android ${version}, number ${minutes}, signed with ${process.env.ANDROID_KEYSTORE ? 'the key of the game' : 'a throwaway key'}`);
  },
  ios() {
    const app = here('ios/App/App'), project = here('ios/App/App.xcodeproj/project.pbxproj');
    change(project, [/IPHONEOS_DEPLOYMENT_TARGET = [\d.]+;/g, 'IPHONEOS_DEPLOYMENT_TARGET = 26.0;'], [/MARKETING_VERSION = [\d.]+;/g, `MARKETING_VERSION = ${short};`], [/CURRENT_PROJECT_VERSION = [\d.]+;/g, `CURRENT_PROJECT_VERSION = ${day.replaceAll('.', '')}.${clock};`]);      // WebGPU needs iOS 26
    change(path.join(app, 'Info.plist'), ['<string>armv7</string>', '<string>arm64</string>'], ['<key>LSRequiresIPhoneOS</key>', `<key>StormCruiserVersion</key>\n\t<string>${version}</string>\n\t<key>ITSAppUsesNonExemptEncryption</key>\n\t<false/>\n\t<key>LSApplicationCategoryType</key>\n\t<string>public.app-category.games</string>\n\t<key>LSRequiresIPhoneOS</key>`]);
    fs.cpSync(here('art/ios.png'), path.join(app, 'Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'));
    for (const f of files(path.join(app, 'Assets.xcassets/Splash.imageset'))) if (f.endsWith('.png')) fs.cpSync(here('art/dark.png'), f);
    console.log(`iOS ${version}, ${short} (${day.replaceAll('.', '')}.${clock})`);
  },
};
const job = process.argv[2]; if (!Object.hasOwn(run, job || '')) { console.error('Use: ' + Object.keys(run).join(', ')); process.exit(1); } run[job]();
