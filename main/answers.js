// Quick answers in the address bar: sums ("45*12", "15% of 240") and unit conversions ("5 km in miles").
// Worked out here by a small parser; what you type is never run as code.

// ---------- Sums ----------
function calc(input) {
  let s = String(input).toLowerCase().trim().replace(/=$/, '').replace(/[×]/g, '*').replace(/[÷]/g, '/').replace(/[−–]/g, '-').replace(/\*\*/g, '^');
  if (/^\d{1,4}([-/])\d{1,2}\1\d{1,4}$/.test(s)) return null;        // a date
  if (/^\+?\d[\d ]*(-\d+)+$/.test(s) && s.replace(/\D/g, '').length >= 9) return null; // a phone number
  s = s.replace(/(\d|\))\s*x\s*(?=[\d(.])/g, '$1*').replace(/(\d|\))\s*%\s*of\s*(?=[\d(.])/g, '$1%*');
  s = s.replace(/(\d),(?=\d{2,3}(\D|$))/g, '$1').replace(/\s+(?=[-+*/^%()])|(?<=[-+*/^(])\s+/g, '');
  if (!/^[\d.+\-*/^%()]+$/.test(s) || !/[\d)%][-+*/^]|%/.test(s)) return null; // needs something to work out
  let i = 0;
  // Lowest to highest: + -  then  * /  then  a minus sign  then  ^  then  numbers, (…) and %
  const sum = () => { let v = product(); while (s[i] === '+' || s[i] === '-') v = s[i++] === '+' ? v + product() : v - product(); return v; };
  const product = () => { let v = signed(); while (s[i] === '*' || s[i] === '/') v = s[i++] === '*' ? v * signed() : v / signed(); return v; };
  const signed = () => { if (s[i] === '-') { i++; return -signed(); } if (s[i] === '+') { i++; return signed(); } return power(); };
  const power = () => { const v = unit(); if (s[i] === '^') { i++; return v ** signed(); } return v; };
  const unit = () => {
    let v;
    if (s[i] === '(') { i++; v = sum(); if (s[i++] !== ')') throw new Error('bracket'); } else {
      const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
      if (!m) throw new Error('number');
      i += m[0].length;
      v = Number(m[0]);
    }
    while (s[i] === '%') { i++; v /= 100; }
    return v;
  };
  try { const v = sum(); return i === s.length && Number.isFinite(v) ? v : null; } catch { return null; }
}

// ---------- Units: everything relative to one base unit per group ----------
const UNITS = [
  { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 },
  { mg: 1e-6, g: 0.001, kg: 1, tonne: 1000, oz: 0.028349523125, lb: 0.45359237 },
  { ml: 0.001, l: 1, cup: 0.2365882365, pint: 0.473176473, gallon: 3.785411784 },
  { s: 1, min: 60, hour: 3600, day: 86400, week: 604800 },
  { 'km/h': 1 / 3.6, 'm/s': 1, mph: 0.44704, knot: 1852 / 3600 },
  { KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12 },
  { 'm²': 1, 'ft²': 0.09290304, acre: 4046.8564224, hectare: 1e4 },
];
const ALIAS = {
  millimetre: 'mm', millimeter: 'mm', centimetre: 'cm', centimeter: 'cm', metre: 'm', meter: 'm', kilometre: 'km', kilometer: 'km', kms: 'km',
  inch: 'in', inches: 'in', '"': 'in', foot: 'ft', feet: 'ft', yard: 'yd', mile: 'mi',
  milligram: 'mg', gram: 'g', kilogram: 'kg', kilo: 'kg', kgs: 'kg', ton: 'tonne', ounce: 'oz', pound: 'lb', lbs: 'lb',
  millilitre: 'ml', milliliter: 'ml', litre: 'l', liter: 'l', 'us gallon': 'gallon',
  sec: 's', second: 's', minute: 'min', mins: 'min', hr: 'hour', h: 'hour',
  kmph: 'km/h', kph: 'km/h', kmh: 'km/h', 'kilometres per hour': 'km/h', 'miles per hour': 'mph',
  kb: 'KB', mb: 'MB', gb: 'GB', tb: 'TB',
  sqm: 'm²', m2: 'm²', 'sq m': 'm²', sqft: 'ft²', ft2: 'ft²', 'sq ft': 'ft²', 'square feet': 'ft²', 'square metre': 'm²', 'square meter': 'm²',
  c: '°C', celsius: '°C', '°c': '°C', f: '°F', fahrenheit: '°F', '°f': '°F', k: 'K', kelvin: 'K',
};
function unitOf(word) {
  const w = word.trim().toLowerCase();
  for (const x of [w, w.replace(/s$/, '')]) {
    if (ALIAS[x]) return ALIAS[x];
    if (UNITS.some((g) => Object.hasOwn(g, x))) return x;
  }
  return null;
}
const toC = { '°C': (v) => v, '°F': (v) => (v - 32) * 5 / 9, K: (v) => v - 273.15 };
const fromC = { '°C': (v) => v, '°F': (v) => v * 9 / 5 + 32, K: (v) => v + 273.15 };

function convert(input) {
  const m = /^(-?[\d.,]+)\s*([a-z°"][a-z0-9°"/ ]*?)\s+(?:in|to|into|as)\s+([a-z°"][a-z0-9°"/ ]*)$/i.exec(String(input).trim());
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ''));
  const a = unitOf(m[2]), b = unitOf(m[3]);
  if (!Number.isFinite(n) || !a || !b || a === b) return null;
  if (toC[a] && fromC[b]) return { value: fromC[b](toC[a](n)), unit: b };
  const g = UNITS.find((x) => Object.hasOwn(x, a) && Object.hasOwn(x, b));
  return g ? { value: n * g[a] / g[b], unit: b } : null;
}

// 0.30000000000000004 → 0.3; very big or small numbers stay exact enough to use.
const tidy = (v, digits) => String(Number(v.toPrecision(digits)));

// The answer as text to show and copy ("540", "3.10686 mi"), or '' if it isn't a question like that.
function answer(text) {
  const c = convert(text);
  if (c) return `${tidy(c.value, 6)} ${c.unit}`;
  const v = calc(text);
  return v === null ? '' : tidy(v, 12);
}

module.exports = { answer };
