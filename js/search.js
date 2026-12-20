/* ============================================================
   RĪSHEH CAFÉ — search.js
   Instant search index + Persian-aware matching
   ============================================================ */

import { normalizeFa } from './utils.js';

/**
 * Build a normalized haystack for every product once (name, description,
 * category name, ingredients, dietary tags, badge) so typing feels instant.
 */
export function buildSearchIndex(products, categories = []) {
  const catNames = new Map(categories.map((c) => [c.slug, c.name]));
  return products.map((product) => {
    const haystack = normalizeFa(
      [
        product.nameFa,
        product.nameEn,
        product.description,
        catNames.get(product.category) || '',
        ...(Array.isArray(product.ingredients) ? product.ingredients : []),
        ...(Array.isArray(product.dietary) ? product.dietary : []),
        product.badge || ''
      ].join(' ')
    );
    return { ...product, _search: haystack };
  });
}

export function matchesQuery(product, normalizedQuery) {
  if (!normalizedQuery) return true;
  return product._search.includes(normalizedQuery);
}

export const normalizeQuery = normalizeFa;
