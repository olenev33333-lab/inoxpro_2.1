// бургер
const burger = document.querySelector('.burger');
const nav = document.querySelector('.site-nav');
if (burger && nav) {
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
  });
  nav.querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => {
      nav.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    })
  );
}

// плавный скролл
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const el = document.querySelector(id);
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

// ===== Витрина в правом блоке хиро (рандомные карточки, спокойный параллакс) =====
function buildHeroShowcase(list){
  const host = document.querySelector('.hero-art');
  if (!host) return;
  host.innerHTML = '';

  // 4–6 случайных SKU
  const count = Math.max(4, Math.min(6, Math.round(4 + Math.random()*2)));
  const pool = Array.isArray(list) ? [...list] : [];
  const picks = [];
  while(pool.length && picks.length < count){
    const i = Math.floor(Math.random()*pool.length);
    picks.push(pool.splice(i,1)[0]);
  }
  if (picks.length === 0){
    for(let i=0;i<count;i++){
      picks.push({ title:`Модель ${i+1}`, category:'AISI 304', price:'' });
    }
  }

  const rect = host.getBoundingClientRect();
  const cards = [];

  function place(boxW, boxH){
    const padding = 12;
    for(let tries=0; tries<40; tries++){
      const x = padding + Math.random()*(rect.width - boxW - padding*2);
      const y = padding + Math.random()*(rect.height - boxH - padding*2);
      const r = {x,y,w:boxW,h:boxH};
      const overlap = cards.some(c=> !(r.x+r.w < c.x || c.x+c.w < r.x || r.y+r.h < c.y || c.y+c.h < r.y));
      if(!overlap) return {x,y};
    }
    return {x: Math.random()*(rect.width-boxW), y: Math.random()*(rect.height-boxH)};
  }

  picks.forEach((sku)=>{
    const card = document.createElement('div');
    card.className = 'sku-float-card';
    card.style.setProperty('--rot', `${(Math.random()*3 - 1.5).toFixed(1)}deg`);

    const w = Math.min(Math.max(rect.width*0.22, 160), 220);
    const h = Math.min(Math.max(rect.height*0.32, 120), 170);
    const pos = place(w, h);

    // делаем кликабельной к блоку моделей
    card.tabIndex = 0;
    card.setAttribute('role', 'link');
    card.setAttribute('aria-label', (sku?.title || 'Модель') + ' — перейти к моделям');
    const goModels = () => {
      const target =
        document.querySelector('#models') ||
        document.getElementById('models') ||
        document.querySelector('[data-anchor="models"]') ||
        document.getElementById('sku-grid');
      if (target) target.scrollIntoView({behavior:'smooth', block:'start'});
    };
    card.addEventListener('click', goModels);
    card.addEventListener('keydown', (e)=>{
      if(e.key==='Enter' || e.key===' '){ e.preventDefault(); goModels(); }
    });

    card.style.width  = `${w}px`;
    card.style.height = `${h}px`;

    if (sku?.image){
      const img = document.createElement('img');
      img.src = sku.image; img.alt = sku.title || '';
      card.append(img);
    } else {
      const ph = document.createElement('div');
      ph.style.cssText = 'width:100%;height:100%;display:grid;place-items:center;background:rgba(255,255,255,.03);color:#bcd7cf;font-weight:800;';
      ph.textContent = sku?.title || 'Модель';
      card.append(ph);
    }

    const tag = document.createElement('div');
    tag.className = 'tag';
    tag.textContent = (sku?.category || sku?.slug || 'Инокс Про');
    card.append(tag);

    if (sku?.price){
      const pr = document.createElement('div');
      pr.className = 'price';
      pr.textContent = typeof sku.price === 'number'
        ? new Intl.NumberFormat('ru-RU').format(sku.price) + ' ₽'
        : sku.price;
      card.append(pr);
    }

    host.append(card);
    card.style.transform = `translate3d(${pos.x}px,${pos.y}px,0) rotate(var(--rot))`;

    cards.push({
      el: card,
      x: pos.x, y: pos.y, w, h,
      ox: pos.x, oy: pos.y,
      tx: pos.x, ty: pos.y,
      phase: Math.random()*Math.PI*2
    });
  });

  // спокойный параллакс + лёгкий «дрейф»
  let mouse = {x: rect.left + rect.width/2, y: rect.top + rect.height/2};
  host.addEventListener('mousemove', e=>{ mouse = {x: e.clientX, y: e.clientY}; });
  host.addEventListener('mouseleave', ()=>{ mouse = {x: rect.left + rect.width/2, y: rect.top + rect.height/2}; });

  let t = 0;
  function animate(){
    t += 0.016;

    const strength = 5;
    const driftAmp = 2.5;
    const follow   = 0.035;

    const hostRect = host.getBoundingClientRect();

    cards.forEach(c=>{
      const cx = c.x + c.w/2 + hostRect.left;
      const cy = c.y + c.h/2 + hostRect.top;

      const dx = cx - mouse.x;
      const dy = cy - mouse.y;
      const d  = Math.max(1, Math.hypot(dx,dy));
      const k = Math.min(1, 140/d);

      const offX = (dx/d) * strength * k;
      const offY = (dy/d) * strength * k;

      const driftX = Math.cos(t*0.35 + c.phase) * driftAmp;
      const driftY = Math.sin(t*0.4  + c.phase*1.1) * driftAmp;

      c.tx = c.ox + offX + driftX;
      c.ty = c.oy + offY + driftY;

      c.x += (c.tx - c.x) * follow;
      c.y += (c.ty - c.y) * follow;

      c.el.style.transform = `translate3d(${c.x}px,${c.y}px,0) rotate(var(--rot))`;
    });

    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  window.addEventListener('resize', ()=>{
    const r = host.getBoundingClientRect();
    const scaleX = r.width / rect.width;
    const scaleY = r.height / rect.height;
    cards.forEach(c=>{
      c.ox *= scaleX; c.oy *= scaleY;
      c.x = c.ox; c.y = c.oy;
      c.w *= scaleX; c.h *= scaleY;
      c.el.style.width  = `${c.w}px`;
      c.el.style.height = `${c.h}px`;
    });
  }, {passive:true});
}

// ===== Каталог (ниже по странице) =====
async function loadSkus(){
  const grid=document.getElementById('sku-grid');
  const empty=document.getElementById('sku-empty');
  try{
    const r=await fetch('/api/skus');
    if(!r.ok) throw new Error('bad');
    const list=await r.json();

    buildHeroShowcase(Array.isArray(list)?list:[]);

    if(!grid) return;
    if(!Array.isArray(list)||list.length===0){
      grid.innerHTML='';
      if(empty) empty.style.display='';
      return;
    }
    if(empty) empty.style.display='none';
    grid.innerHTML=list.map(x=>`
      <article class="card">
        ${x.image?`<img src="${x.image}" alt="${x.title||''}" style="width:100%;height:180px;object-fit:cover;border-radius:12px;border:1px solid rgba(255,255,255,.08);margin-bottom:10px">`:''}
        <h3>${x.title||''}</h3>
        <div class="muted">${x.category||''}${x.slug?` • ${x.slug}`:''}</div>
        ${x.specs?`<div>${x.specs}</div>`:''}
        ${x.description?`<div class="muted">${x.description}</div>`:''}
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
          <strong>${typeof x.price==='number'?new Intl.NumberFormat('ru-RU').format(x.price)+' ₽':(x.price||'')}</strong>
          <a class="btn ghost" href="#calc">Запросить</a>
        </div>
      </article>
    `).join('');
  }catch{
    if(grid){ grid.innerHTML=''; if(empty) empty.style.display=''; }
    buildHeroShowcase([]);
  }
}
loadSkus();

// ===== Лид-форма =====
const leadForm=document.getElementById('lead-form');
const leadStatus=document.getElementById('lead-status');
leadForm?.addEventListener('submit',async e=>{
  e.preventDefault();
  leadStatus.textContent='Отправляем...';
  const data=Object.fromEntries(new FormData(leadForm).entries());
  try{
    const r=await fetch('/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    if(r.ok){leadStatus.textContent='Готово!'; leadForm.reset();}
    else{leadStatus.textContent='Ошибка';}
  }catch{leadStatus.textContent='Сеть недоступна';}
});

/* ===== живое свечение: супер-плавно, половины экрана соблюдаем ===== */
(function(){
  if(document.getElementById('glow-layer')) return;
  const layer=document.createElement('div');
  layer.id='glow-layer';
  const b1=document.createElement('div'); b1.className='blob b1';
  const b2=document.createElement('div'); b2.className='blob b2';
  const vg=document.createElement('div'); vg.className='vignette';
  document.body.prepend(layer); layer.append(b1,b2,vg);

  let W=window.innerWidth,H=window.innerHeight;
  const CENTER_MARGIN = 10;
  const home={
    b1:{x:W*0.10,y:H*0.08,s:1.05,o:0.45},
    b2:{x:W*0.65,y:H*0.25,s:1.00,o:0.35}
  };
  const state={
    b1:{...home.b1,vx:0,vy:0},
    b2:{...home.b2,vx:0,vy:0},
    t:0
  };

  function halfW(el,fallback){const w=el.getBoundingClientRect().width||fallback;return w/2;}
  const mid=()=>window.innerWidth/2;

  function render(){
    b1.style.transform=`translate3d(${state.b1.x}px,${state.b1.y}px,0) scale(${state.b1.s})`;
    b1.style.opacity=state.b1.o;
    b2.style.transform=`translate3d(${state.b2.x}px,${state.b2.y}px,0) scale(${state.b2.s})`;
    b2.style.opacity=state.b2.o;
  }
  function clampHalves(){
    const m=mid();
    const c1=state.b1.x+halfW(b1,0.7*W);
    if(c1>m-CENTER_MARGIN){state.b1.x=m-CENTER_MARGIN-halfW(b1,0.7*W); if(state.b1.vx>0) state.b1.vx=0;}
    const c2=state.b2.x+halfW(b2,0.58*W);
    if(c2<m+CENTER_MARGIN){state.b2.x=m+CENTER_MARGIN-halfW(b2,0.58*W); if(state.b2.vx<0) state.b2.vx=0;}
  }

  function tick(){
    state.t+=0.016;
    state.b1.s=home.b1.s+0.02*Math.sin(state.t*0.04+1.1);
    state.b2.s=home.b2.s+0.025*Math.sin(state.t*0.03+0.3);
    const k=0.0005, damp=0.985;
    for(const key of ['b1','b2']){
      const st=state[key], hm=home[key];
      st.vx+=(hm.x-st.x)*k; st.vy+=(hm.y-st.y)*k;
      st.x+=st.vx; st.y+=st.vy; st.vx*=damp; st.vy*=damp;
      st.o+=(hm.o-st.o)*0.02;
    }
    clampHalves(); render(); requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  window.addEventListener('mousemove', e=>{
    const m=mid();
    // левая — обычный мягкий отвод
    {
      const cx=state.b1.x+halfW(b1,0.7*W), cy=state.b1.y+0.35*H;
      const dx=cx-e.clientX, dy=cy-e.clientY, d=Math.hypot(dx,dy)+1e-3;
      const base=Math.min(1300,12000/d), nx=dx/d, ny=dy/d;
      state.b1.vx+=nx*base*0.04; state.b1.vy+=ny*base*0.04;
    }
    // правая — горизонтальный импульс только вправо
    {
      const cx=state.b2.x+halfW(b2,0.58*W), cy=state.b2.y+0.35*H;
      const dx=cx-e.clientX, dy=cy-e.clientY, d=Math.hypot(dx,dy)+1e-3;
      const base=Math.min(1300,12000/d), nx=Math.abs(dx)/d, ny=dy/d;
      state.b2.vx+=nx*base*0.04;
      state.b2.vy+=ny*base*0.04;
      if(e.clientX<m){ state.b2.vx+=Math.min(2,(m-e.clientX)/m)*0.6; }
    }
    clampHalves();
    state.b1.o=Math.max(state.b1.o-0.01,0.25);
    state.b2.o=Math.max(state.b2.o-0.01,0.25);
  });

  window.addEventListener('resize',()=>{
    W=window.innerWidth; H=window.innerHeight;
    home.b1.x=W*0.10; home.b1.y=H*0.08;
    home.b2.x=W*0.65; home.b2.y=H*0.25;
    clampHalves();
  });
})();



