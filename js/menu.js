/* ============================================================
   RĪSHEH CAFÉ — menu.js
   Category chips, product grid, featured row, product modal
   ============================================================ */

import {
  $,
  formatPrice,
  faDigits,
  assetPath,
  escapeHtml,
  icon
} from './utils.js';
import { buildSearchIndex, matchesQuery, normalizeQuery } from './search.js';

const CAT_ALL = 'all';

export class ProductModal {
  constructor(dialogEl) {
    this.dialog = dialogEl;
    this.frame = $('.product-modal__frame', dialogEl);
    this.image = $('#modal-image', dialogEl);
    this.badge = $('#modal-badge', dialogEl);
    this.name = $('#modal-name', dialogEl);
    this.en = $('#modal-en', dialogEl);
    this.price = $('#modal-price', dialogEl);
    this.desc = $('#modal-desc', dialogEl);
    this.unavailable = $('#modal-unavailable', dialogEl);
    this.ingredients = $('#modal-ingredients', dialogEl);
    this.dietary = $('#modal-dietary', dialogEl);

    $('.product-modal__close', dialogEl).addEventListener('click', () => this.close());
    dialogEl.addEventListener('click', (event) => {
      if (event.target === dialogEl) this.close();
    });
  }

  open(product) {
    const img = assetPath(product.image || '');
    this.image.src = img;
    this.image.alt = `${product.nameFa} — کافه ریشه`;
    if (product.badge) {
      this.badge.textContent = product.badge;
      this.badge.hidden = false;
    } else {
      this.badge.hidden = true;
    }
    this.name.textContent = product.nameFa;
    this.en.textContent = product.nameEn || '';
    this.price.innerHTML = `${formatPrice(product.price)} <small>تومان</small>`;
    this.desc.textContent = product.description || '';
    this.unavailable.hidden = Boolean(product.available);

    this.ingredients.innerHTML = (product.ingredients || [])
      .map((item) => `<li>${icon('leaf', 'ic ic--leaf')}<span>${escapeHtml(item)}</span></li>`)
      .join('');
    $('.product-modal__ingredients', this.dialog).hidden = !(product.ingredients || []).length;

    this.dietary.innerHTML = (product.dietary || [])
      .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
      .join('');
    this.dietary.hidden = !(product.dietary || []).length;

    if (typeof this.dialog.showModal === 'function') {
      this.dialog.showModal();
    } else {
      // Graceful fallback for browsers without the native dialog API.
      this.dialog.setAttribute('open', '');
    }
  }

  close() {
    if (!this.dialog.open) return;
    if (typeof this.dialog.close === 'function') this.dialog.close();
    else this.dialog.removeAttribute('open');
  }
}

export class MenuController {
  constructor({ products, categories, searchInput, chipsEl, gridEl, featuredEl, countEl, emptyEl, modal }) {
    this.categories = categories
      .filter((c) => c.visible !== false)
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    this.products = buildSearchIndex(products, categories);
    this.searchInput = searchInput;
    this.chips = chipsEl;
    this.grid = gridEl;
    this.featuredWrap = featuredEl;
    this.count = countEl;
    this.empty = emptyEl;
    this.modal = modal;
    this.activeCat = CAT_ALL;
    this.query = '';
    this.normQuery = '';
  }

  init() {
    this.renderChips();
    this.bindEvents();
    this.render();
  }

  /* ---------- events ---------- */

  bindEvents() {
    this.chips.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-cat]');
      if (chip) this.setCategory(chip.dataset.cat);
    });

    const searchWrap = this.searchInput.closest('.search-box');
    const clearBtn = searchWrap.querySelector('.search-clear');
    const onType = () => {
      this.query = this.searchInput.value;
      this.normQuery = normalizeQuery(this.query);
      searchWrap.classList.toggle('is-filled', this.searchInput.value.length > 0);
      this.render();
    };
    this.searchInput.addEventListener('input', onType);
    clearBtn.addEventListener('click', () => {
      this.searchInput.value = '';
      onType();
      this.searchInput.focus();
    });

    this.empty.addEventListener('click', (event) => {
      const suggest = event.target.closest('[data-suggest]');
      if (suggest) {
        this.searchInput.value = suggest.dataset.suggest;
        onType();
        this.searchInput.focus();
        return;
      }
      if (event.target.closest('[data-clear]')) {
        this.reset();
        this.searchInput.focus();
      }
    });

    const openCard = (event) => {
      const card = event.target.closest('[data-id]');
      if (!card) return;
      const product = this.products.find((p) => p.id === card.dataset.id);
      if (product) this.modal.open(product);
    };
    this.grid.addEventListener('click', openCard);
    this.featuredWrap.addEventListener('click', openCard);
  }

  setCategory(slug) {
    this.activeCat = slug;
    this.render();
    const activeChip = this.chips.querySelector(`[data-cat="${CSS.escape(slug)}"]`);
    activeChip?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    const menuTop = this.grid.getBoundingClientRect().top + window.scrollY - 150;
    if (window.scrollY > menuTop) {
      window.scrollTo({ top: menuTop, behavior: 'smooth' });
    }
  }

  reset() {
    this.searchInput.value = '';
    const searchWrap = this.searchInput.closest('.search-box');
    if (searchWrap) searchWrap.classList.remove('is-filled');
    this.query = '';
    this.normQuery = '';
    this.activeCat = CAT_ALL;
    this.render();
  }

  filtered() {
    return this.products.filter(
      (p) =>
        (this.activeCat === CAT_ALL || p.category === this.activeCat) &&
        matchesQuery(p, this.normQuery)
    );
  }

  /* ---------- rendering ---------- */

  renderChips() {
    const counts = new Map();
    this.products.forEach((p) => {
      counts.set(p.category, (counts.get(p.category) || 0) + 1);
    });
    const chip = (slug, label, count) => `
      <button type="button" class="chip" data-cat="${slug}" aria-pressed="false">
        ${escapeHtml(label)}
        ${count != null ? `<span class="chip__count">${faDigits(count)}</span>` : ''}
      </button>`;
    this.chips.innerHTML =
      chip(CAT_ALL, 'همه', this.products.length) +
      this.categories
        .map((c) => chip(c.slug, c.name, counts.get(c.slug) || 0))
        .join('');
  }

  cardHTML(product) {
    const unavailable = !product.available;
    const tags = (product.dietary || []).slice(0, 2);
    return `
      <button type="button" class="product-card${unavailable ? ' is-unavailable' : ''}"
              data-id="${escapeHtml(product.id)}" aria-haspopup="dialog"
              aria-label="${escapeHtml(product.nameFa)}، ${formatPrice(product.price)} تومان — مشاهده جزئیات">
        <span class="product-card__media">
          <img src="${assetPath(product.image)}" alt="${escapeHtml(product.nameFa)} — کافه ریشه"
               loading="lazy" decoding="async" width="460" height="345">
          ${product.badge ? `<span class="badge">${escapeHtml(product.badge)}</span>` : ''}
          ${unavailable ? '<span class="product-card__soldout">ناموجود</span>' : ''}
        </span>
        <span class="product-card__body">
          <span class="product-card__top">
            <span class="product-card__name">${escapeHtml(product.nameFa)}</span>
            <span class="product-card__price">${formatPrice(product.price)} <small>تومان</small></span>
          </span>
          <span class="product-card__en">${escapeHtml(product.nameEn || '')}</span>
          <span class="product-card__desc">${escapeHtml(product.description || '')}</span>
          ${tags.length ? `<span class="product-card__tags">${tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</span>` : ''}
          <span class="product-card__cta" aria-hidden="true">جزئیات ${icon('chevron', 'ic ic--chevron')}</span>
        </span>
      </button>`;
  }

  featuredHTML() {
    const picks = this.products.filter((p) => p.featured);
    if (!picks.length) {
      this.featuredWrap.hidden = true;
      return;
    }
    this.featuredWrap.hidden = false;
    this.featuredWrap.innerHTML = `
      <div class="featured__head">
        <p class="kicker kicker--en">Barista’s Picks</p>
        <h3 class="featured__title">پیشنهاد ریشه</h3>
      </div>
      <div class="featured__track" role="list">
        ${picks
          .map(
            (p) => `
          <button type="button" class="featured-card${p.available ? '' : ' is-unavailable'}" role="listitem"
                  data-id="${escapeHtml(p.id)}" aria-haspopup="dialog"
                  aria-label="${escapeHtml(p.nameFa)}، ${formatPrice(p.price)} تومان — مشاهده جزئیات">
            <span class="featured-card__media">
              <img src="${assetPath(p.image)}" alt="${escapeHtml(p.nameFa)} — کافه ریشه"
                   loading="lazy" decoding="async" width="460" height="345">
            </span>
            <span class="featured-card__name">${escapeHtml(p.nameFa)}</span>
            <span class="featured-card__price">${formatPrice(p.price)} <small>تومان</small></span>
          </button>`
          )
          .join('')}
      </div>`;
  }

  groupHeadHTML(category, index, count) {
    return `
      <div class="menu-group__head">
        <span class="menu-group__num" aria-hidden="true">${faDigits(String(index).padStart(2, '0'))}</span>
        <div class="menu-group__meta">
          <p class="kicker kicker--en">${escapeHtml(category.nameEn || '')}</p>
          <h3 class="menu-group__title">${escapeHtml(category.name)}</h3>
          <p class="menu-group__desc">${escapeHtml(category.description || '')}</p>
        </div>
        <span class="menu-group__count">${faDigits(count)} مورد</span>
      </div>`;
  }

  render() {
    /* chips active state */
    [...this.chips.children].forEach((chipEl) => {
      const isActive = chipEl.dataset.cat === this.activeCat;
      chipEl.classList.toggle('is-active', isActive);
      chipEl.setAttribute('aria-pressed', String(isActive));
    });

    const items = this.filtered();
    const searching = Boolean(this.normQuery);

    /* featured row only on the default view */
    if (!searching && this.activeCat === CAT_ALL) {
      this.featuredHTML();
    } else {
      this.featuredWrap.hidden = true;
    }

    /* count line */
    if (searching) {
      this.count.innerHTML = `${faDigits(items.length)} نتیجه برای «${escapeHtml(this.query.trim())}»`;
      this.count.hidden = false;
    } else {
      this.count.hidden = true;
    }

    /* grid */
    if (!items.length) {
      this.grid.innerHTML = '';
      this.empty.hidden = false;
      return;
    }
    this.empty.hidden = true;

    if (searching) {
      this.grid.innerHTML = `<div class="menu-grid">${items.map((p) => this.cardHTML(p)).join('')}</div>`;
      return;
    }

    if (this.activeCat !== CAT_ALL) {
      const category = this.categories.find((c) => c.slug === this.activeCat);
      this.grid.innerHTML = `
        <section class="menu-group">
          ${this.groupHeadHTML(category, this.categories.indexOf(category) + 1, items.length)}
          <div class="menu-grid">${items.map((p) => this.cardHTML(p)).join('')}</div>
        </section>`;
      return;
    }

    this.grid.innerHTML = this.categories
      .map((category) => {
        const group = items.filter((p) => p.category === category.slug);
        if (!group.length) return '';
        return `
          <section class="menu-group" id="group-${category.slug}">
            ${this.groupHeadHTML(category, this.categories.indexOf(category) + 1, group.length)}
            <div class="menu-grid">${group.map((p) => this.cardHTML(p)).join('')}</div>
          </section>`;
      })
      .join('');
  }
}
