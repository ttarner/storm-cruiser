// The source that AltStore reads: what the app is, and the IPA of each of the newest releases. See docs/release.md.
//   node altstore.js NOTES.md     prints it, with the IPA in out/ as the newest version
// AltStore refuses an IPA whose version, build, hash or permissions differ from what stands here, so nothing is written by hand.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), { createHash } = require('crypto'), versionOf = require('./version');
const repo = 'ttarner/storm-cruiser', site = 'https://ttarner.github.io/storm-cruiser/', out = 'out', KEEP = 10, now = versionOf();
const pick = (files, get) => files.find(f => get(f).endsWith('.ipa'));
// the list of changes in a release's text, which is the last thing in it
const changes = text => (text.split(/\*\*Changed since [^*]+\*\*/)[1] || '').split('\n').filter(l => l.startsWith('- ')).join('\n') || 'Small changes.';
const entry = (tag, name, size, sha256, text) => { const v = versionOf(tag); return { version: v.short, buildVersion: v.build, date: v.date, localizedDescription: `${v.version}\n\n${changes(text)}`, downloadURL: `https://github.com/${repo}/releases/download/${v.version}/${name}`, size, sha256, minOSVersion: '26.0' }; };

const releases = JSON.parse(execFileSync('gh', ['api', `repos/${repo}/releases?per_page=50`], { encoding: 'utf8', maxBuffer: 1e8 })), versions = [];
for (const r of releases) { const f = pick(r.assets, a => a.name); if (r.draft || r.prerelease || r.tag_name === now.version || !f?.digest) continue; versions.push(entry(r.tag_name, f.name, f.size, f.digest.replace('sha256:', ''), r.body || '')); }
const mine = fs.existsSync(out) && pick(fs.readdirSync(out), f => f);
if (mine) {
  const file = path.join(out, mine), data = fs.readFileSync(file), plist = execFileSync('unzip', ['-p', file, 'Payload/App.app/Info.plist'], { encoding: 'latin1' }), app = execFileSync('unzip', ['-Z1', file], { encoding: 'utf8' });
  for (const s of [now.short, now.build, 'io.github.ttarner.stormcruiser']) if (!plist.includes(s)) throw new Error(`The IPA does not say ${s}, so AltStore would refuse it`);
  if (/UsageDescription/.test(plist) || /\.appex\//.test(app)) throw new Error('The app asks for a permission or has an extension now: list it under appPermissions');
  versions.push(entry('HEAD', mine, data.length, createHash('sha256').update(data).digest('hex'), fs.readFileSync(process.argv[2], 'utf8')));
}
if (!versions.length) throw new Error('No release has an IPA');
versions.sort((a, b) => a.date < b.date ? 1 : -1);      // AltStore takes the first for the newest

const art = f => `${site}app/art/store/${f}`, shots = (kind, width, height, names) => names.map(n => ({ imageURL: art(`${kind}-${n}.jpg`), width, height }));
console.log(JSON.stringify({
  name: 'Storm Cruiser', identifier: 'io.github.ttarner.stormcruiser.source', subtitle: 'A storm follows your ship across a cursed sea.',
  description: 'The newest version of Storm Cruiser, straight from its releases on GitHub.',
  iconURL: `${site}app/art/ios.png`, headerURL: `${site}docs/cover.jpg`, website: site, tintColor: '#1f6e53', featuredApps: ['io.github.ttarner.stormcruiser'],
  apps: [{
    name: 'Storm Cruiser', bundleIdentifier: 'io.github.ttarner.stormcruiser', developerName: 'ttarner', subtitle: 'Every island is a bet. The storm does not wait.', category: 'games', tintColor: '#1f6e53', iconURL: `${site}app/art/ios.png`,
    localizedDescription: 'A storm follows your ship across a cursed sea. Every island is a bet: turn aside for what it holds, or keep ahead of the storm. A voyage takes 10 to 15 minutes and ends at a ghost ship.\n\nThe wind and the waves are real enough to sail by, and free sailing has no storm at all, just for that.\n\nIt needs iOS 26 or later and no connection. It speaks English, German, Spanish, French, Italian and Portuguese.',
    screenshots: { iphone: shots('iphone', 804, 1748, ['storm', 'boss', 'crowd']), ipad: shots('ipad', 1640, 1180, ['storm', 'crowd']) },
    appPermissions: { entitlements: [], privacy: {} }, versions: versions.slice(0, KEEP),
  }],
  news: [],
}, null, 2));
