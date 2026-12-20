/* ============================================================
   RĪSHEH CAFÉ — utils.js
   Shared helpers: DOM, formatting, Persian normalization, icons
   ============================================================ */

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const faNumber = new Intl.NumberFormat('fa-IR');

/** 220000 → «۲۲۰٬۰۰۰» (Persian digits + proper thousand separators) */
export const formatPrice = (value) => faNumber.format(Number(value) || 0);

/** 12 → «۱۲» */
export const faDigits = (value) => String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

/**
 * Normalize Persian/Arabic text for instant search:
 * unify ی/ك, drop diacritics & tatweel, treat ZWNJ as space,
 * convert Persian/Arabic digits to Latin ones.
 */
export function normalizeFa(input = '') {
  return String(input)
    .toLowerCase()
    .replace(/[\u064A\u0649]/g, '\u06CC')            // ي ى → ی
    .replace(/\u0643/g, '\u06A9')                    // ك → ک
    .replace(/[\u0622\u0623\u0625]/g, '\u0627')      // آ أ إ → ا
    .replace(/\u0629/g, '\u0647')                    // ة → ه
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')     // harakat + tatweel
    .replace(/\u200C/g, ' ')                         // ZWNJ → space
    .replace(/[\u06F0-\u06F9]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0x06F0 + 48))
    .replace(/[\u0660-\u0669]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0x0660 + 48))
    .replace(/\s+/g, ' ')
    .trim();
}

/** Pages CMS may store media paths with a leading slash; keep everything
    relative so the site also works under /repo-name/ on GitHub Pages. */
export const assetPath = (path = '') => {
  const clean = String(path).trim().replace(/^\/+/, '');
  if (!clean) return '';
  if (/^(https?:|data:|blob:)/i.test(clean)) return clean;
  return new URL(`../${clean}`, import.meta.url).href;
};

export function debounce(fn, wait = 140) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Inline icon from the SVG sprite defined in index.html */
export const icon = (name, cls = 'ic') =>
  `<svg class="${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;

/** Wrap the brand word «ریشه» in an accent span for display titles. */
export function accentBrandTitle(text = '') {
  return escapeHtml(text).replace(/ریشه/g, '<em class="accent">ریشه</em>');
}
