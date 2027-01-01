// The text of a release: how to install it, and what has changed since the one before.
const { execFileSync } = require('child_process'), path = require('path'), fs = require('fs');
const git = (...a) => { try { return execFileSync('git', ['-C', path.join(__dirname, '..'), ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
const version = execFileSync('node', [path.join(__dirname, 'prepare.js'), 'version'], { encoding: 'utf8' }).trim(), ipa = !fs.existsSync('out') || fs.readdirSync('out').some(f => f.endsWith('.ipa')), own = process.env.OWN_KEY === 'true', repo = 'https://github.com/ttarner/storm-cruiser';
const last = git('describe', '--tags', '--abbrev=0', '--match', '2[0-9][0-9][0-9].*', 'HEAD^'), list = last ? git('log', '--format=- %s', `${last}..HEAD`, '--', 'index.html', 'game', 'icons', 'app') : '';
console.log(`Play it in the browser: https://ttarner.github.io/storm-cruiser/

**Android** (12 or later, with a current Android System WebView): open \`storm-cruiser-${version}.apk\` on the phone and allow the installation.${own ? '' : ' This build is signed with a throwaway key, so Android refuses to install it over another version: remove the old one first. That also removes its harbour and log.'}

**iPhone and iPad** (iOS 26 or later): ${ipa ? `\`storm-cruiser-${version}-unsigned.ipa\` is not signed, and iOS only opens signed apps. AltStore Classic can sign it with your own Apple account and keep it up to date: add the source \`${repo}/releases/latest/download/altstore.json\`. The website, added to the Home Screen, is the easier way.` : 'GitHub had no Mac free, so the IPA is missing here. The website, added to the Home Screen, has the same game.'}

Everything is inside, so the apps need no connection. The version stands at the foot of the settings.${list ? `\n\n**Changed since ${last}**\n\n${list}\n\n${repo}/compare/${last}...${version}` : ''}`);
