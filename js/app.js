/* ============================================================
   RĪSHEH CAFÉ — app.js (entry module)
   Loads JSON content, fills configurable sections, boots the menu
   ============================================================ */

import { $, $$, assetPath, escapeHtml, accentBrandTitle, debounce, icon } from './utils.js';
import { MenuController, ProductModal } from './menu.js';

function loadJSON(path) {
  return fetch(path, { headers: { Accept: 'application/json' } }).then((res) => {
    if (!res.ok) throw new Error(`${path} → HTTP ${res.status}`);
    return res.json();
  });
}

/* ---------- configurable sections ---------- */

function applySettings(s) {
  /* SEO metadata stays configurable */
  document.title = s.seoTitle || `${s.nameFa} | منوی آنلاین`;
  const setMeta = (selector, value) => {
    const el = document.head.querySelector(selector);
    if (el && value) el.setAttribute('content', value);
  };
  setMeta('meta[name="description"]', s.seoDescription);
  setMeta('meta[property="og:title"]', s.seoTitle);
  setMeta('meta[property="og:description"]', s.seoDescription);

  const siteUrl = s.siteUrl ? new URL(s.siteUrl, window.location.href).href : window.location.href;
  const canonicalUrl = siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`;
  const heroImageUrl = new URL(assetPath(s.heroImage || 'assets/images/brand/hero.webp'), window.location.href).href;
  setMeta('meta[property="og:url"]', canonicalUrl);
  setMeta('meta[property="og:image"]', heroImageUrl);

  const canonicalLink = document.head.querySelector('link[rel="canonical"]');
  if (canonicalLink) canonicalLink.href = canonicalUrl;

  const structuredData = document.querySelector('script[type="application/ld+json"]');
  if (structuredData) {
    try {
      const schema = JSON.parse(structuredData.textContent);
      schema.name = s.nameFa || schema.name;
      schema.alternateName = s.nameEn || schema.alternateName;
      schema.slogan = s.tagline || schema.slogan;
      schema.url = canonicalUrl;
      schema.image = heroImageUrl;
      schema.telephone = s.phoneHref || schema.telephone;
      if (schema.address && s.address) schema.address.streetAddress = s.address;
      structuredData.textContent = JSON.stringify(schema);
    } catch (error) {
      console.warn('[risheh] Structured data could not be updated.', error);
    }
  }

  /* header */
  $('#brand-name-fa').textContent = s.nameFa;
  $('#brand-name-en').textContent = s.nameEn;
  $('#topbar-hours').textContent = s.hours?.[0] ? `${s.hours[0].days}، ${s.hours[0].time}` : '';
  const phoneTop = $('#topbar-phone');
  phoneTop.href = `tel:${s.phoneHref}`;
  phoneTop.querySelector('span').textContent = s.phoneDisplay;
  const headerPhone = $('#header-phone');
  headerPhone.href = phoneTop.href;
  headerPhone.querySelector('span').textContent = s.phoneDisplay;

  /* hero */
  $('#hero-kicker').textContent = s.heroKicker;
  $('#hero-title').innerHTML = accentBrandTitle(s.heroTitle);
  $('#hero-subtitle').textContent = s.heroSubtitle;
  const heroImage = $('#hero-image');
  heroImage.src = assetPath(s.heroImage);
  heroImage.alt = `${s.nameFa} — ${s.tagline}`;
  const heroCta = $('#hero-cta');
  heroCta.href = s.heroCtaHref || '#menu';
  heroCta.textContent = '';
  heroCta.insertAdjacentHTML('beforeend', `${escapeHtml(s.heroCtaText)} ${icon('arrow')}`);
  $('#hero-secondary').href = s.heroSecondaryHref || '#visit';
  $('#hero-secondary').textContent = s.heroSecondaryText;
  $('#hero-chips').innerHTML = (s.heroHighlights || [])
    .map((h) => `<span class="hero__chip">${icon('leaf')}<span>${escapeHtml(h)}</span></span>`)
    .join('');
  $('#hero-float').textContent = s.tagline;

  /* intro */
  $('#intro-quote').textContent = s.introQuote;
  $('#intro-title').textContent = s.introTitle;
  $('#intro-kicker').textContent = s.introKicker;
  $('#intro-kicker-en').textContent = s.introKickerEn;
  $('#intro-body').innerHTML = String(s.introBody || '')
    .split(/\n\s*\n/)
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join('');
  const introImage = $('#intro-image');
  introImage.src = assetPath(s.introImage);
  introImage.alt = `${s.nameFa} — فضای داخلی کافه`;

  /* visit */
  $('#visit-address').textContent = s.address;
  const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.mapsQuery || s.address)}`;
  $('#visit-maps').href = mapsHref;
  const visitPhone = $('#visit-phone');
  visitPhone.href = `tel:${s.phoneHref}`;
  $('#visit-phone-number').textContent = s.phoneDisplay;
  $('#visit-note').textContent = s.visitNote;
  $('#visit-instagram').href = s.instagram;
  $('#visit-telegram').href = s.telegram;
  const hoursHTML = (s.hours || [])
    .map((h) => `<li class="hours-row"><span>${escapeHtml(h.days)}</span><span class="hours-row__time">${escapeHtml(h.time)}</span></li>`)
    .join('');
  $('#hours-list').innerHTML = hoursHTML;
  $('#footer-hours').innerHTML = (s.hours || [])
    .map((h) => `<li><span>${escapeHtml(h.days)}</span><span>${escapeHtml(h.time)}</span></li>`)
    .join('');

  /* footer */
  $('#footer-tagline').textContent = s.tagline;
  $('#footer-note').textContent = s.footerNote;
  $('#footer-copy').textContent = s.copyright;
  const footerInsta = $('#footer-instagram');
  footerInsta.href = s.instagram;
  const footerTelegram = $('#footer-telegram');
  footerTelegram.href = s.telegram;
}

function renderGallery(items = []) {
  const track = $('#gallery-track');
  const list = items
    .filter((g) => g.image)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  if (!list.length) {
    $('#gallery').hidden = true;
    return;
  }
  track.innerHTML = list
    .map(
      (g) => `
      <figure class="gallery-item">
        <img src="${assetPath(g.image)}" alt="${escapeHtml(g.caption || 'گالری کافه ریشه')}"
             loading="lazy" decoding="async" width="520" height="624">
        ${g.caption ? `<figcaption>${escapeHtml(g.caption)}</figcaption>` : ''}
      </figure>`
    )
    .join('');
}

/* ---------- header, nav, motion ---------- */

function setupHeader() {
  const header = $('#site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const headerInner = header.querySelector('.header-inner');
  const setHeaderVar = () => {
    const rowHeight = headerInner ? headerInner.getBoundingClientRect().height : 72;
    document.documentElement.style.setProperty('--header-h', `${Math.ceil(rowHeight)}px`);
  };
  setHeaderVar();
  window.addEventListener('resize', debounce(setHeaderVar, 160));
  window.addEventListener('load', setHeaderVar);
}

function setupMobileNav() {
  const header = $('#site-header');
  const toggle = $('#nav-toggle');
  const close = () => {
    header.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded', 'false');
  };
  toggle.addEventListener('click', () => {
    const open = header.classList.toggle('nav-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  $$('#mobile-nav a, #mobile-nav button').forEach((el) => el.addEventListener('click', close));
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });
}

function setupReveal() {
  const targets = $$('.reveal');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    targets.forEach((el) => el.classList.add('in-view'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -48px' }
  );
  targets.forEach((el) => io.observe(el));
}

function setupSearchShortcut(input) {
  window.addEventListener('keydown', (event) => {
    if (
      event.key === '/' &&
      document.activeElement !== input &&
      !document.querySelector('dialog[open]')
    ) {
      event.preventDefault();
      input.focus();
      input.select();
    }
  });
}

function showLoadError(error) {
  console.error('[risheh]', error);
  const box = $('#menu-error');
  const grid = $('#menu-grid');
  const skeleton = $('#menu-skeleton');
  if (skeleton) skeleton.hidden = true;
  if (grid) grid.innerHTML = '';
  const fileHint =
    window.location.protocol === 'file:'
      ? 'شما این صفحه را مستقیم از فایل باز کرده‌اید. برای بارگیری محتوا، یک وب‌سرور محلی اجرا کنید: <code>python3 -m http.server 8000</code>'
      : 'ارتباط با فایل‌های محتوا برقرار نشد. دوباره تلاش کنید یا فایل‌های <code>content/</code> را بررسی کنید.';
  if (box) {
    box.innerHTML = `
      <div class="error-box">
        <h3>منو بارگیری نشد</h3>
        <p>${fileHint}</p>
      </div>`;
    box.hidden = false;
  }
}

/* ---------- boot ---------- */

async function boot() {
  const [settings, categoriesData, productsData, galleryData] = await Promise.all([
    loadJSON('content/settings.json'),
    loadJSON('content/categories.json'),
    loadJSON('content/products.json'),
    loadJSON('content/gallery.json')
  ]);

  applySettings(settings);
  renderGallery(galleryData.gallery || []);

  const modal = new ProductModal($('#product-modal'));
  const menu = new MenuController({
    products: productsData.products || [],
    categories: categoriesData.categories || [],
    searchInput: $('#menu-search'),
    chipsEl: $('#cat-nav'),
    gridEl: $('#menu-grid'),
    featuredEl: $('#featured'),
    countEl: $('#menu-count'),
    emptyEl: $('#menu-empty'),
    modal
  });
  menu.init();

  $('#menu-skeleton').hidden = true;
  setupHeader();
  setupMobileNav();
  setupReveal();
  setupSearchShortcut(menu.searchInput);
}

boot().catch(showLoadError);
