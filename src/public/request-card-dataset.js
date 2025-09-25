/* public/request-card-dataset.js (v1.4) */
(function(){
  document.addEventListener('DOMContentLoaded', () => {
    const btns = Array.from(document.querySelectorAll('button, a')).filter(b => /запросить/i.test(b.textContent||''));
    btns.forEach(btn => {
      const card = btn.closest('[data-product-card], .model-card, .product-card, .card, li, article, div');
      if (!card) return;

      // Заголовок по размерам, иначе h1/h2/h3/.title
      let title = '';
      for (const n of Array.from(card.querySelectorAll('*'))) {
        const t = (n.textContent||'').trim().replace(/[×]/g,'x');
        if (/^\d+(?:\s*[x]\s*\d+){1,2}$/i.test(t)) { title = `Стеллаж ${t}`; break; }
      }
      if (!title) {
        const h = card.querySelector('h1,h2,h3,.title,.card-title');
        title = h ? h.textContent.trim() : '';
      }

      const priceNode = card.querySelector('.price,[class*="price"],.cost,[class*="cost"]');
      const priceText = priceNode ? priceNode.textContent : card.textContent;
      const m = String(priceText||'').match(/(\d[\d\s]{0,15})\s*₽/);
      const price = m ? m[1].replace(/\s+/g,'') : '';

      const img = card.getAttribute('data-image') || (card.querySelector('img') ? card.querySelector('img').getAttribute('src') : '');

      if (title && !btn.hasAttribute('data-title')) btn.setAttribute('data-title', title);
      if (price && !btn.hasAttribute('data-price')) btn.setAttribute('data-price', price);
      if (img && !btn.hasAttribute('data-image')) btn.setAttribute('data-image', img);
      if (!btn.hasAttribute('data-request-btn')) btn.setAttribute('data-request-btn', '');
    });
  });
})();
