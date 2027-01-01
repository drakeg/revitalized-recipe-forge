// Optional ingredient swaps for a recipe, offered gently: at most three, and only ones that make a real difference.
// Savings are worked out by running the recipe through nutrition.js twice. No number when it can't be worked out.
// No swap adds a common allergen that the ingredient it replaces doesn't already have.
import { estimate } from './nutrition.js';

const LIGHT = /\b(light|lite|lean|reduced|low|lower|less|skim|nonfat|part)\b|fat.free|non.fat|no.salt|unsalted|vegan|dairy.free/i;
// [what to look for, its name, the swap, how to make it work, words that mean leave it alone]
const SWAPS = [
  [/\bsour cream\b/i, 'sour cream', 'plain nonfat Greek yogurt', 'Stir it in off the heat so it stays smooth.'],
  [/\b(heavy whipping cream|heavy cream|whipping cream)\b/i, 'heavy cream', 'fat-free evaporated milk', "Good in soups and sauces. It won't whip."],
  [/\b(mayonnaise|mayo)\b/i, 'mayonnaise', 'light mayonnaise', 'Use the same amount.'],
  [/\bcream cheese\b/i, 'cream cheese', 'light cream cheese', 'Let it soften first so it blends in.'],
  [/\b(ground beef|ground chuck|hamburger meat)\b/i, 'ground beef', '93% lean ground beef', 'It cooks a little faster, so take it off the heat sooner.', /9\d ?%/],
  [/\bbacon\b/i, 'bacon', 'turkey bacon', 'Cook it slowly to get it crisp.', /turkey|fat|grease|dripping|bits|canadian/i],
  [/\b(sharp cheddar|cheddar)( cheese)?\b/i, 'cheddar', 'reduced-fat cheddar', 'Grate it finely and it melts better.', /soup/i],
  [/\b(whole milk )?ricotta( cheese)?\b/i, 'ricotta', 'part-skim ricotta', 'Use the same amount.'],
  [/\b(chicken|beef) (broth|stock)\b/i, 'broth', (m) => `low-sodium ${m[0].toLowerCase()}`, 'Taste at the end and salt it the way you like.'],
  [/\bsoy sauce\b/i, 'soy sauce', 'low-sodium soy sauce', 'Use the same amount.'],
  [/\btomato sauce\b/i, 'tomato sauce', 'no-salt-added tomato sauce', 'Taste at the end and salt it the way you like.'],
  [/\b(long grain )?(white )?rice\b/i, 'white rice', 'brown rice', 'More fiber. It needs a little more water and time.', /brown|wild|flour|noodle|vinegar|wine|paper|cereal|krisp|cauliflower|arborio|sushi|sticky|pudding/i, true],
  [/\b(spaghetti|macaroni|penne|linguine|fettuccine|rigatoni)\b/i, 'pasta', (m) => `whole wheat ${m[0].toLowerCase()}`, 'More fiber. Check it a minute early.', /whole|squash|sauce|cheese/i, true],
];

// { from, to, tip, save: { cal, fat, sodium } per serving, or null }
export function swaps(text, max = 3) {
  if (!text) return [];
  const lines = String(text).split(/\r?\n/), now = estimate(text), seen = new Set(), out = [];
  for (const [i, line] of lines.entries()) {
    const t = line.trim().replace(/^[-*•·]\s*/, '');
    // Steps aren't ingredients, and neither are lines with no amount.
    if (/^(step )?\d+[.):]\s|^(steps?|directions?|instructions?|method|preparation)\b/i.test(t)) { if (out.length || seen.size || i > 3) break; continue; }
    if (!/^[\d¼½¾⅓⅔⅛⅜⅝⅞]/.test(t) || LIGHT.test(t)) continue;
    for (const [find, from, to, tip, not, fiber] of SWAPS) {
      const m = line.match(find);
      if (!m || seen.has(from) || not?.test(line)) continue;
      seen.add(from);
      const name = typeof to === 'function' ? to(m) : to;
      const then = now?.ok ? estimate(lines.with(i, line.replace(find, name)).join('\n')) : null;
      let save = null;
      if (then?.ok && !fiber) {
        save = { cal: now.cal - then.cal, fat: now.fat - then.fat, sodium: now.sodium - then.sodium };
        if (save.cal < 20 && save.sodium < 100) continue; // not worth bringing up
      }
      out.push({ from, to: name, tip, save });
    }
  }
  const worth = (s) => (s.save ? Math.max(s.save.cal, 0) + Math.max(s.save.sodium, 0) / 5 : 0);
  return out.sort((a, b) => worth(b) - worth(a)).slice(0, max);
}

// "about 60 fewer calories and 250 mg less sodium per serving", or "".
export function saving(s) {
  const parts = [s?.cal >= 20 && `${s.cal} fewer calories`, s?.sodium >= 100 && `${s.sodium.toLocaleString('en-US')} mg less sodium`].filter(Boolean);
  return parts.length ? `about ${parts.join(' and ')} per serving` : '';
}
