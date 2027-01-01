// Rough nutrition per serving, worked out from a recipe's own ingredient list with USDA values (lib/foods.js).
// No outside service. If a sizeable ingredient can't be read, it gives no number instead of a wrong one.
import { FOODS } from './foods.js';

const FRAC = { '¼': ' 1/4', '½': ' 1/2', '¾': ' 3/4', '⅓': ' 1/3', '⅔': ' 2/3', '⅛': ' 1/8', '⅜': ' 3/8', '⅝': ' 5/8', '⅞': ' 7/8' };
const GRAMS = { lb: 453.6, pound: 453.6, oz: 28.35, ounce: 28.35, g: 1, gram: 1, kg: 1000, kilogram: 1000 };
const CUPS = { cup: 1, c: 1, tbsp: 1 / 16, tablespoon: 1 / 16, tbs: 1 / 16, tsp: 1 / 48, teaspoon: 1 / 48, pint: 2, pt: 2, quart: 4, qt: 4, gallon: 16, ml: 1 / 236.6, milliliter: 1 / 236.6, l: 4.23, liter: 4.23, litre: 4.23, pinch: 1 / 768, dash: 1 / 384, 'fl oz': 1 / 8, 'fluid ounce': 1 / 8 };
const PIECES = { slice: 'slice', strip: 'slice', wedge: 'slice', rasher: 'slice', leaf: 'leaf', bunch: 'bunch', clove: 'each', stalk: 'each', rib: 'each', head: 'each', ear: 'each', piece: 'each', fillet: 'each', link: 'each', envelope: 'each', packet: 'each', whole: 'each' };
const BOXES = ['can', 'package', 'pkg', 'jar', 'box', 'bag', 'bottle', 'carton', 'container', 'tub', 'tin', 'block'];
const TINY = ['tsp', 'teaspoon', 'pinch', 'dash', 'sprig', 'drop'];
const SIZES = { large: 'lg', big: 'lg', small: 'sm', medium: '', thin: '', thick: '', heaping: '', level: '', scant: '', generous: '', fresh: '', extra: '', 'of': '' };
// Words that turn a food into a different one, such as "tomato soup" or "clam juice".
const OTHER = new Set('soup mix chip sauce juice paste powder dressing ale syrup extract seasoning substitute gravy jelly bouillon cube pork broth stock vinegar oil fat liver salad pie cake starch seed green filling spread topping cereal candy pudding wrapper crumb flake chestnut eyed split nectar soda liqueur dough batter crust stuffing instant vegan'.split(' '));
// Things people leave unmeasured that barely change the numbers.
const LIGHT = /spray|lettuce|lemon|lime|parsley|chive|cilantro|basil|dill|garnish|pepper|paprika|herb|water|ice\b|watercress|thyme|oregano|bay/i;
const RICH = /pork|beef|chicken|turkey|bacon|sausage|ham\b|fish|cheese|butter|cream|\boil|lard|gravy|sugar|syrup|nuts?\b|bread|bun|rice|pasta|noodle|mayo|salt/i;

function one(w) {
  if (/^(molasses|hummus|asparagus|couscous|swiss)$/.test(w) || w.length < 4) return w;
  if (/^(lea|loa|hal)ves$/.test(w)) return w.slice(0, -3) + 'f';
  if (/ies$/.test(w)) return w.slice(0, -3) + 'y';
  if (/(oes|ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2);
  return /[^su]s$/.test(w) ? w.slice(0, -1) : w;
}
const NAMES = FOODS.flatMap((f) => f.n.map((n) => ({ f, w: n.split(' ').map(one) }))).sort((a, b) => b.w.length - a.w.length);
const byName = (n) => FOODS.find((f) => f.n.includes(n)), SPICE = byName('black pepper'), BELL = byName('bell pepper');
const SINGLE = new Set(NAMES.filter((n) => n.w.length === 1).map((n) => n.w[0]));

function food(text) {
  // Only the food itself: "chicken, cut like bacon" is chicken, and "beef or turkey" is beef.
  const head = text.replace(/\bno (added )?salt( added)?\b/g, ' ').replace(/half (and|&) half/g, 'half and_half').replace(/bread (and|&) butter (pickle|chip)s?/g, 'sweet pickle').split(/,| or | and | with | for | in | plus |\//)[0].replace('and_half', 'and half')
    .replace(/\b(low|reduced|full|non) ?fat\b|\bfat free\b/g, ' '); // describes the food; the variants in foods.js still see it
  const words = head.replace(/[^a-z0-9% ]/g, ' ').split(/\s+/).filter(Boolean).map(one);
  let best;
  for (const n of NAMES) {
    if (best && n.w.length < best.w.length) break;
    for (let i = words.length - n.w.length; i >= 0; i--) {
      if (n.w.every((w, k) => words[i + k] === w) && (!best || i > best.i)) { best = { ...n, i }; break; }
    }
  }
  if (!best) return null;
  const rest = words.filter((_, k) => k < best.i || k >= best.i + best.w.length);
  if (rest.some((w) => OTHER.has(w) || SINGLE.has(w))) return null;
  // "1 cup chopped peppers" is the vegetable, not the spice.
  if (best.f === SPICE && /\bpeppers\b/.test(head)) return BELL;
  return best.f;
}

const Q = '(?:\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d*\\.\\d+|\\d+)';
const num = (s) => s.trim().split(/\s+/).reduce((t, x) => { const [a, b] = x.split('/'); return t + (b ? a / b : +a); }, 0);
const START = new RegExp(`^(${Q})(?:\\s*(?:-|–|to|or)\\s*(${Q}))?\\s*`);

const clean = (s) => s.replace(/[¼½¾⅓⅔⅛⅜⅝⅞]/g, (c) => FRAC[c]).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/⁄/g, '/').replace(/[’']/g, '')
  .replace(/\bT(?:bsp?|bs)?\b\.?/g, 'tbsp').replace(/\bt\b\.?/g, 'tsp').toLowerCase()
  .replace(/(\d)-(\d+\/\d)/g, '$1 $2').replace(/([a-z\d])-(?=[a-z])/g, '$1 ').replace(/\b(oz|lb|tsp|tbsp|pkg|pt|qt|fl)s?\./g, '$1').replace(/\s+/g, ' ').trim();

function item(line) {
  const text = clean(line), m = text.match(START);
  if (!m) return null;
  let qty = m[2] ? (num(m[1]) + num(m[2])) / 2 : num(m[1]);
  let rest = text.slice(m[0].length), size = '', box = null;
  const paren = rest.match(new RegExp(`\\(?\\b(?:about )?(${Q}) ?(oz|ounces?|g|grams?|lbs?|pounds?)\\b[^)]*\\)?`));
  rest = rest.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  let words = rest.split(' ');
  const skipSizes = () => { while (words.length > 1 && words[0] in SIZES) { size = SIZES[words[0]] || size; words.shift(); } };
  skipSizes();
  // "2 15 oz cans beans"
  const inner = words.join(' ').match(new RegExp(`^(${Q}) ?(oz|ounce|g|gram|lb|pound) (\\w+)`));
  if (inner && BOXES.includes(one(inner[3]))) { box = num(inner[1]) * GRAMS[inner[2]]; words = words.join(' ').slice(inner[0].length).trim().split(' '); }
  const two = words.slice(0, 2).map(one).join(' '), u = one(words[0] || '');
  let unit = '';
  if (box === null) {
    if (two in CUPS) { unit = two; words.splice(0, 2); }
    else if ((u in GRAMS || u in CUPS || u in PIECES || BOXES.includes(u) || TINY.includes(u) || u === 'stick') && two !== 'rib eye') { unit = u; words.shift(); }
    if (BOXES.includes(unit) && paren) box = num(paren[1]) * GRAMS[one(paren[2])];
  }
  // "3 cloves" of the spice, or "2 ribs", name the food with the unit word.
  if (!words.join('').length && unit) { words = [unit]; unit = ''; }
  skipSizes();
  const tiny = TINY.includes(unit), f = food(words.join(' '));
  if (/\boil\b|shortening|lard/.test(text) && /fry/.test(text)) return { frying: true };
  if (!f) return { unknown: true, tiny };
  const v = (f.v || []).find(([re]) => new RegExp(re).test(BOXES.includes(unit) || box !== null ? `${text} can` : text));
  const has = (w) => new RegExp(`\\b${w}\\b`).test(text);
  let g;
  if (box !== null) g = box * (has('cans?') || f.can ? f.can ?? 1 : 1);
  else if (BOXES.includes(unit)) g = f.pack;
  else if (GRAMS[unit]) g = GRAMS[unit];
  else if (CUPS[unit]) g = f.cup * CUPS[unit];
  else if (unit === 'stick') g = 113;
  else if (unit === 'sprig' || unit === 'drop') g = 1;
  else if (PIECES[unit]) g = f[PIECES[unit]] ?? (unit === 'clove' || unit === 'whole' ? f.each : undefined);
  else if (has('leaf|leaves') && f.leaf) g = f.leaf;
  else if (has('slices?|wedges?') && f.slice) g = f.slice;
  else g = f[size] ?? f.each;
  if (!(g > 0)) return { unknown: true, tiny };
  return { g: g * qty, p: v ? v[1] : f.p };
}

export function servings(text) {
  const m = clean(text).match(/\b(?:serves|servings?|makes|yields?|feeds)\b\s*:?\s*(?:about |up to )?(\d+)(?:\s*(?:-|–|to)\s*(\d+))?\s*(\w*)/) ;
  const after = clean(text).match(/\b(\d+)(?:\s*(?:-|–|to)\s*(\d+))? (?:servings|portions)\b/);
  // "Makes 24 cookies" isn't a number of servings.
  const s = after || (m && (/^(serves|serving|feeds)/.test(m[0]) || /^(people|person)$/.test(m[3])) ? m : null);
  if (!s) return null;
  const n = s[2] ? (+s[1] + +s[2]) / 2 : +s[1];
  return n >= 1 && n <= 100 ? n : null;
}

// null: no recipe. { ok: false, why, item }: can't estimate. { ok: true, ... }: numbers per serving.
export function estimate(text) {
  if (!text) return null;
  const n = servings(text);
  if (!n) return { ok: false, why: 'servings' };
  const sum = [0, 0, 0, 0], skipped = [];
  let used = 0, frying = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim().replace(/^[-*•·]\s*/, '');
    if (/^(step )?\d+[.):]\s|^(steps?|directions?|instructions?|method|preparation)\b/i.test(line)) { if (used) break; else continue; }
    if (/\b(serves|servings?|yields?|makes|feeds)\b/i.test(line)) continue;
    const list = line.replace(/^[^:\d]{1,40}:\s*/, '');
    // Several measured items on one line, but not "beef, 93% lean" or commas inside brackets.
    for (const part of list.split(/[,;](?![^(]*\))\s*(?=[\d¼½¾⅓⅔⅛](?![\d.]*\s*%))/)) {
      const t = part.trim();
      if (!t) continue;
      const r = item(t);
      if (!r) {
        // No amount given. Mention it if it could matter; ignore plain sentences.
        const bits = t.length < 90 && !/[.!?]$/.test(t) ? t.split(/,| and /) : [];
        for (const b of bits) {
          if (/fry/i.test(b) && /oil|lard|shortening/i.test(b)) frying = true;
          else if (!LIGHT.test(b) && (RICH.test(b) || food(clean(b).replace(/\b(to|for) .*/, '')))) skipped.push(b.trim());
        }
      } else if (r.frying) frying = true;
      else if (r.unknown) { if (!r.tiny) return { ok: false, why: 'unknown', item: t.slice(0, 80) }; skipped.push(t.slice(0, 80)); }
      else { used++; r.p.forEach((x, i) => { sum[i] += x * r.g / 100; }); }
    }
  }
  if (used < 2) return { ok: false, why: 'few' };
  const [cal, fat, sodium, protein] = sum.map((x) => x / n);
  if (cal > 4000) return { ok: false, why: 'odd' };
  return { ok: true, servings: n, cal: Math.round(cal / 10) * 10, fat: Math.round(fat), sodium: Math.round(sodium / 10) * 10, protein: Math.round(protein), frying, skipped: skipped.slice(0, 6) };
}
