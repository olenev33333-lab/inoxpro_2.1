// токен в localStorage
const TOK_KEY = 'inox_token';
const getToken = () => localStorage.getItem(TOK_KEY);
const setToken = t => localStorage.setItem(TOK_KEY, t);
const clearToken = () => localStorage.removeItem(TOK_KEY);
const show = (id, on=true) => document.getElementById(id).style.display = on ? '' : 'none';

async function fetchAuth(url, opts={}){
  const headers = Object.assign({}, opts.headers||{});
  const t = getToken();
  if (t) headers['Authorization'] = 'Bearer ' + t;
  const res = await fetch(url, Object.assign({}, opts, { headers }));
  if (res.status === 401 || res.status === 403) throw new Error('auth');
  return res;
}

// логин
async function login(username, password){
  const r = await fetch('/api/login', {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ username, password })
  });
  const j = await r.json();
  if (!r.ok || !j.ok) throw new Error(j.error || 'login_failed');
  setToken(j.token);
}

// UI логина
const loginForm = document.getElementById('login-form');
const loginStatus = document.getElementById('login-status');
loginForm?.addEventListener('submit', async e=>{
  e.preventDefault();
  loginStatus.textContent = 'Проверяем...';
  const { username, password } = Object.fromEntries(new FormData(loginForm).entries());
  try{
    await login(username, password);
    loginStatus.textContent = 'Ок';
    await initData();
  }catch(err){
    clearToken();
    loginStatus.textContent = 'Неверные данные';
  }
});

// загрузка данных
async function loadLeads(){
  const el = document.getElementById('leads'); el.textContent='Загрузка...';
  const res = await fetchAuth('/api/leads'); const data = await res.json();
  el.innerHTML = '<div class="panel"><table><thead><tr><th>Дата</th><th>Имя</th><th>Телефон</th><th>Email</th><th>Тип</th><th>Комментарий</th></tr></thead><tbody>' +
    data.map(x=>`<tr><td>${new Date(x.created_at).toLocaleString('ru-RU')}</td><td>${x.name||''}</td><td>${x.phone||''}</td><td>${x.email||''}</td><td>${x.segment||''}</td><td>${(x.comment||'').replace(/</g,'&lt;')}</td></tr>`).join('') +
    '</tbody></table></div>';
}

async function loadSkus(){
  const el = document.getElementById('skus'); el.textContent='Загрузка...';
  const res = await fetchAuth('/api/skus/all'); const data = await res.json();
  el.innerHTML = '<div class="panel"><table><thead><tr><th>Фото</th><th>Название</th><th>Цена</th><th>Категория</th><th>Активен</th><th></th></tr></thead><tbody>' +
    data.map(x=>`<tr>
      <td>${x.image? `<img src="${x.image}" style="width:64px;height:48px;object-fit:cover;border-radius:6px;border:1px solid #333">` : '—'}</td>
      <td><strong>${x.title}</strong><br><span class="muted">${x.slug||''}</span></td>
      <td>${Intl.NumberFormat('ru-RU').format(x.price)} ₽</td>
      <td>${x.category||''}</td>
      <td>${x.active? '✓' : '—'}</td>
      <td style="white-space:nowrap">
        <button class="btn ghost btn-edit" data-id="${x.id}">Редактировать</button>
        <button class="btn ghost btn-del" data-id="${x.id}">Удалить</button>
      </td>
    </tr>`).join('') + '</tbody></table></div>';

  el.querySelectorAll('.btn-del').forEach(b=>b.addEventListener('click', async ev=>{
    const id = ev.currentTarget.dataset.id;
    if (!confirm('Удалить SKU?')) return;
    const r = await fetchAuth('/api/skus/'+id, { method:'DELETE' });
    if (r.ok) loadSkus(); else alert('Ошибка удаления');
  }));

  el.querySelectorAll('.btn-edit').forEach(b=>b.addEventListener('click', async ev=>{
    const id = ev.currentTarget.dataset.id;
    const resAll = await fetchAuth('/api/skus/all'); const all = await resAll.json();
    const item = all.find(x=>x.id===id);
    if (!item) return;
    const title = prompt('Название', item.title); if (title===null) return;
    const price = Number(prompt('Цена', item.price)); if (!price) return alert('Неверная цена');
    const slug = prompt('slug (латиница)', item.slug||'')||'';
    const category = prompt('Категория', item.category||'')||'';
    const specs = prompt('Спеки', item.specs||'')||'';
    const description = prompt('Описание', item.description||'')||'';
    const image = prompt('URL картинки', item.image||'')||'';
    const active = confirm('Активировать товар?');
    const r = await fetchAuth('/api/skus/'+id, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({title, price, slug, category, specs, description, image, active: active?1:0}) });
    if (r.ok) loadSkus(); else alert('Ошибка сохранения');
  }));
}

// добавление SKU
document.getElementById('sku-form')?.addEventListener('submit', async e=>{
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.currentTarget).entries());
  data.price = Number(data.price);
  data.active = e.currentTarget.querySelector('input[name="active"]').checked ? 1 : 0;
  const r = await fetchAuth('/api/skus', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data) });
  if (r.ok){ e.currentTarget.reset(); loadSkus(); } else alert('Ошибка добавления SKU');
});

// аплоад
document.getElementById('upload-btn')?.addEventListener('click', async ()=>{
  const f = document.getElementById('imgfile').files[0];
  if (!f) return alert('Выберите файл');
  const fd = new FormData(); fd.append('image', f);
  const txt = document.getElementById('upload-status'); txt.textContent = 'Загрузка...';
  const r = await fetchAuth('/api/upload', { method:'POST', body: fd });
  const j = await r.json();
  if (j.ok){ document.querySelector('input[name="image"]').value = j.url; txt.textContent = 'Готово: ' + j.url; }
  else txt.textContent = 'Ошибка загрузки';
});

// init
async function initData(){
  try{
    await fetchAuth('/api/leads'); // проверим токен
    show('login-box', false);
    show('leads-box', true);
    show('skus-box', true);
    await Promise.all([loadLeads(), loadSkus()]);
  }catch(e){
    clearToken();
    show('login-box', true);
    show('leads-box', false);
    show('skus-box', false);
  }
}
initData();
