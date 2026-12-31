// The languages of the game. English is written in the code itself and is the key: tr('Pause') gives the word in the language chosen, or the English one when a line is missing.
// Each other language is one file in game/lang. node tools/tongues.js finds what is missing, too long or cannot be drawn.
// 'Again|card' and 'Again' are two keys for one English word that other languages say in two ways: what follows the bar is never shown.
export const TONGUES = { en: 'English', de: 'Deutsch', es: 'Español', fr: 'Français', it: 'Italiano', pt: 'Português' }, KEY = 'open-ocean-tongue';
const LOCALE = { en: 'en', de: 'de', es: 'es', fr: 'fr', it: 'it', pt: 'pt-BR' };
let words = {}, code = 'en', rule = new Intl.PluralRules('en'), form = new Intl.NumberFormat('en');
export const asked = new Set();                                             // every key met so far, for the checks

export const tongue = () => code;
// {0}, {1} ... are filled with what follows
export function tr(key, ...a) { asked.add(key); const s = Object.hasOwn(words, key) ? words[key] : key.split('|')[0]; return a.length ? s.replace(/\{(\d)\}/g, (_, i) => a[i]) : s; }
export const nr = n => form.format(n);
// one or many: {0} is the number itself
export const many = (n, one, more, ...a) => tr(rule.select(n) === 'one' ? one : more, nr(n), ...a);
// a table of words, all at once
export const all = o => typeof o === 'string' ? tr(o) : Array.isArray(o) ? o.map(all) : Object.fromEntries(Object.entries(o).map(([k, v]) => [k, all(v)]));

// the one chosen before, or the first of the device's own that is here
export function wanted(saved, own = []) { for (const c of [saved, ...own]) { const k = String(c || '').slice(0, 2).toLowerCase(); if (Object.hasOwn(TONGUES, k)) return k; } return 'en'; }
// The game goes by where a key is, not by what is printed on it: what a French keyboard calls Z is our W. The browser knows the layout, or the device's language gives a hint
let caps = {};
export const cap = k => caps[k] || k;
export const keyed = (s, letters) => s.replace(/(?<![\p{L}\d'’])[A-Z](?![\p{L}\d'’])/gu, k => letters.includes(k) ? cap(k) : k);
async function layout() {
  const own = navigator.language || ''; if (/^fr(?!-(CA|CH))/.test(own)) caps = { W: 'Z', A: 'Q', Q: 'A', Z: 'W', M: ',' };
  const m = await navigator.keyboard?.getLayoutMap?.(); if (!m?.size) return;
  caps = {}; for (const k of 'QWERTASDFGHJKLZXCVBNMP') { const c = m.get('Key' + k)?.toUpperCase(); if (c && /^[A-Z,;.]$/.test(c)) caps[k] = c; }
}
// to be called once, before any other file with words is loaded: they read their tables as they load
export async function speak(c) {
  await Promise.race([layout().catch(() => {}), new Promise(r => setTimeout(r, 300))]);
  if (c !== 'en') { words = (await import(`./lang/${c}.js`)).default; code = c; rule = new Intl.PluralRules(LOCALE[c]); form = new Intl.NumberFormat(LOCALE[c]); }
}
// the words that stand in the page itself; the name of the game stays
export function page(root) {
  const put = s => { const k = s.trim(); return Object.hasOwn(words, k) ? s.replace(k, () => words[k]) : s; };
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, n => /^(SCRIPT|STYLE|svg|H1)$/.test(n.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  for (let n; n = walk.nextNode();) if (n.nodeType === 3) { const v = put(n.data); if (v !== n.data) n.data = v; } else for (const a of ['aria-label', 'title']) if (n.hasAttribute(a)) n.setAttribute(a, put(n.getAttribute(a)));
}
