/* public/request-cart.js (v1.4) */
(function () {
  const LS_KEY = 'quoteCart:v1';
  const CART_ID = 'quote-cart';
  const moneyFmt = (n) => new Intl.NumberFormat('ru-RU').format(Number(n || 0)) + ' ₽';
  const escapeHtml = (s) => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();

  function parsePrice(text) {
    if (!text) return 0;
    const m = String(text).match(/(\d[\d\s]{0,15})\s*₽(?!.*₽)/);
    if (m) return Number(m[1].replace(/\s+/g, '')) || 0;
    const m2 = String(text).match(/(\d[\d\s]{0,15})(?!.*\d)/);
    return m2 ? Number(m2[1].replace(/\s+/g, '')) || 0 : 0;
  }

  const load = () => { try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch { return []; } };
  const save = (v) => { try { localStorage.setItem(LS_KEY, JSON.stringify(v)); } catch {} };
  const keyOf = (it) => [norm(it.title).toLowerCase(), Number(it.price)||0, it.image||''].join('::');

  function addItem(data) {
    const items = load();
    const key = keyOf(data);
    const idx = items.findIndex((x) => x._key === key);
    if (idx >= 0) items[idx].qty = clamp(Number(items[idx].qty)+1,1,999);
    else items.push({_key:key, title:norm(data.title)||'Стеллаж', price:Number(data.price)||0, image:data.image||'', qty:1});
    save(items);
  }
  function setQty(key, qty) { const items = load(); const i = items.findIndex(x=>x._key===key); if (i>=0){ items[i].qty = clamp(Number(qty)||1,1,999); save(items);} }
  const removeKey = (k) => save(load().filter(x=>x._key!==k));

  function findForm() {
    return document.querySelector('[data-quote-form]') ||
           document.querySelector('form#quote-form') ||
           document.querySelector('section[id*="расч" i] form') ||
           document.querySelector('section[id*="получ" i] form') ||
           document.querySelector('form');
  }
  function findTopRow(form) {
    const name = form.querySelector('input[name="name" i], input[placeholder*="имя" i]');
    const phone = form.querySelector('input[name="phone" i], input[placeholder*="тел" i]');
    const email = form.querySelector('input[name="email" i], input[type="email"]');
    function row(el){ return el && (el.closest('.row,.form-row,.grid,.grid-row,.inputs,.columns,.container') || el.parentElement); }
    return row(email) || row(phone) || row(name) || form.firstElementChild;
  }

  function buildCart() {
    const el = document.createElement('div');
    el.id = CART_ID;
    el.className = 'quote-cart';
    el.innerHTML = `
      <div class="quote-cart__head">
        <div class="quote-cart__title">Вы выбрали</div>
        <div class="quote-cart__meta"><span class="quote-cart__count">0</span> поз.</div>
      </div>
      <div class="quote-cart__list" role="list"></div>
      <div class="quote-cart__foot">
        <div class="quote-cart__total"><span>Итого:</span><strong class="quote-cart__total-value">0 ₽</strong></div>
        <button type="button" class="btn btn--ghost btn--sm quote-cart__clear">Очистить</button>
      </div>
      <input type="hidden" name="selected_items_json">
      <input type="hidden" name="selected_items_total">
      <input type="hidden" name="selected_items_total_human">
      <input type="hidden" name="selected_items_ids">
    `;
    return el;
  }
  function placeCart(form, cart) {
    const anchor = document.getElementById('quote-cart-anchor');
    if (anchor) { anchor.innerHTML=''; anchor.appendChild(cart); return; }
    const row = findTopRow(form);
    if (row && row.parentElement) {
      if (row.nextSibling) row.parentElement.insertBefore(cart, row.nextSibling);
      else row.parentElement.appendChild(cart);
    } else { form.appendChild(cart); }
  }
  function ensureCart(form) {
    let cart = document.getElementById(CART_ID);
    if (!cart) {
      cart = buildCart();
      placeCart(form, cart);
      cart.querySelector('.quote-cart__clear').addEventListener('click', ()=>{ save([]); render(form); });
    }
    return cart;
  }

  function render(form) {
    const cart = ensureCart(form);
    const list = cart.querySelector('.quote-cart__list');
    const countEl = cart.querySelector('.quote-cart__count');
    const totalEl = cart.querySelector('.quote-cart__total-value');

    const fJSON = cart.querySelector('input[name="selected_items_json"]');
    const fTotal = cart.querySelector('input[name="selected_items_total"]');
    const fTotalHuman = cart.querySelector('input[name="selected_items_total_human"]');
    const fIds = cart.querySelector('input[name="selected_items_ids"]');

    const items = load();
    list.innerHTML = '';
    let total = 0;
    items.forEach((it) => {
      const sum = (Number(it.price)||0) * (Number(it.qty)||1);
      total += sum;
      const row = document.createElement('div');
      row.className = 'quote-cart__item';
      row.setAttribute('role','listitem');
      row.innerHTML = `
        <div class="quote-cart__thumb">${it.image ? `<img src="${it.image}" alt="">` : `<div class="quote-cart__noimg"></div>`}</div>
        <div class="quote-cart__info">
          <div class="quote-cart__name">${escapeHtml(it.title)}</div>
          <div class="quote-cart__price">${moneyFmt(it.price)}</div>
        </div>
        <div class="quote-cart__qty">
          <button type="button" class="quote-cart__btn qty-dec">−</button>
          <input type="number" class="quote-cart__input" min="1" max="999" value="${it.qty}">
          <button type="button" class="quote-cart__btn qty-inc">+</button>
        </div>
        <button type="button" class="quote-cart__remove" title="Удалить">×</button>
      `;
      row.querySelector('.qty-dec').addEventListener('click', ()=>{ setQty(it._key, Number(it.qty)-1); render(form); });
      row.querySelector('.qty-inc').addEventListener('click', ()=>{ setQty(it._key, Number(it.qty)+1); render(form); });
      row.querySelector('.quote-cart__input').addEventListener('input', (e)=>{ setQty(it._key, e.target.value); render(form); });
      row.querySelector('.quote-cart__remove').addEventListener('click', ()=>{ removeKey(it._key); render(form); });
      list.appendChild(row);
    });
    countEl.textContent = String(items.length);
    totalEl.textContent = moneyFmt(total);

    // В БД уходит чистая структура
    const exportJson = items.map((x)=>({title:x.title, price:Number(x.price)||0, qty:Number(x.qty)||1, sum:(Number(x.price)||0)*(Number(x.qty)||1)}));
    fJSON.value = JSON.stringify(exportJson);
    fTotal.value = String(total);
    fTotalHuman.value = moneyFmt(total);
    fIds.value = items.map(x=>x.title).join(', ');
  }

  function extractTitleFromCard(card) {
    if (!card) return '';
    // ищем размеры вида 400x700x2000 → «Стеллаж 400x700x2000»
    for (const n of Array.from(card.querySelectorAll('*'))) {
      const t = n.textContent.trim().replace(/[×]/g,'x');
      if (/^\d+(?:\s*[x]\s*\d+){1,2}$/i.test(t)) return `Стеллаж ${t}`;
    }
    const h = card.querySelector('h1,h2,h3,.title,.card-title');
    return h ? h.textContent.trim() : '';
  }

  function extractFromCard(btn) {
    const card = btn.closest('[data-product-card], .model-card, .product-card, .card, li, article, div');
    const titleAttr = btn.getAttribute('data-title') || (card && card.getAttribute('data-title'));
    const priceAttr = btn.getAttribute('data-price') || (card && card.getAttribute('data-price'));
    const imgAttr   = btn.getAttribute('data-image') || (card && card.getAttribute('data-image'));

    let titleDom = extractTitleFromCard(card);
    let priceDom = 0;
    if (card) {
      const priceNode = card.querySelector('.price,[class*="price"],.cost,[class*="cost"]');
      priceDom = parsePrice(priceNode ? priceNode.textContent : card.textContent);
    }
    const imgDom = card && card.querySelector('img') ? card.querySelector('img').getAttribute('src') : '';

    return { title: norm(titleAttr || titleDom || 'Стеллаж'),
             price: Number(priceAttr || priceDom) || 0,
             image: imgAttr || imgDom || '' };
  }

  document.addEventListener('DOMContentLoaded', () => {
    const form = findForm(); if (!form) return;
    ensureCart(form); render(form);
    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-request-btn], .js-request, button, a');
      if (!t) return;
      const isReq = t.hasAttribute('data-request-btn') || /запросить/i.test(t.textContent || '') || t.getAttribute('data-action') === 'request';
      if (!isReq) return;
      e.preventDefault();
      addItem(extractFromCard(t));
      render(form);
    });
  });
})();

