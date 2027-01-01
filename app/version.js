// The version of a commit, and the numbers that the stores' own fields want, which may only hold digits and must grow.
const path = require('path'), { execFileSync } = require('child_process');
module.exports = (ref = 'HEAD') => {
  const [day, sha, at] = execFileSync('git', ['-C', path.join(__dirname, '..'), 'log', '-1', '--abbrev=40', '--date=format-local:%Y.%m.%d', '--format=%cd %H %ct', ref, '--'], { encoding: 'utf8', env: { ...process.env, TZ: 'UTC' } }).trim().split(' '), t = new Date(at * 1000);
  // the minutes since 2026 on Android, the date and minute on iOS
  return { version: `${day}-${sha.slice(0, 7)}`, date: t.toISOString().replace('.000', ''), minutes: Math.floor(at / 60 - Date.UTC(2026, 0, 1) / 6e4), short: day.split('.').map(Number).join('.'), build: `${day.replaceAll('.', '')}.${t.getUTCHours() * 60 + t.getUTCMinutes()}` };
};
