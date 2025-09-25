// server.js v3 (ESM) — заявки + товары + загрузка файлов

import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import multer from 'multer';
import sqlite3pkg from 'sqlite3';
const sqlite3 = sqlite3pkg.verbose();

import { fileURLToPath } from 'node:url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const DB_PATH = path.join(__dirname, 'data.db');
const db = new sqlite3.Database(DB_PATH);

// статика
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));

// парсеры
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// uploads
const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, uploadsDir),
  filename: (_, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    cb(null, Date.now() + '-' + Math.random().toString(16).slice(2) + ext);
  }
});
const upload = multer({ storage });

// ===== ИНИЦИАЛИЗАЦИЯ БД =====
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT,
    name TEXT,
    phone TEXT,
    email TEXT,
    segment TEXT,
    comment TEXT,
    items_json TEXT,
    items_total INTEGER,
    items_total_human TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT,
    title TEXT,
    price INTEGER,
    image_url TEXT
  )`);

  db.all(`PRAGMA table_info(requests)`, (err, rows = []) => {
    if (err) { console.error(err); return; }
    const has = n => rows.some(r => r.name === n);
    if (!has('items_json'))        db.run('ALTER TABLE requests ADD COLUMN items_json TEXT');
    if (!has('items_total'))       db.run('ALTER TABLE requests ADD COLUMN items_total INTEGER');
    if (!has('items_total_human')) db.run('ALTER TABLE requests ADD COLUMN items_total_human TEXT');
  });
});

// ===== API: ЗАЯВКИ =====
app.post('/submit', (req, res) => {
  const now = new Date().toLocaleString('ru-RU');
  const {
    name = '',
    phone = '',
    email = '',
    segment = '',
    comment = '',
    selected_items_json = '[]',
    selected_items_total = '0',
    selected_items_total_human = ''
  } = req.body || {};

  db.run(
    `INSERT INTO requests
     (created_at,name,phone,email,segment,comment,items_json,items_total,items_total_human)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [
      now,
      String(name), String(phone), String(email),
      String(segment), String(comment),
      String(selected_items_json),
      Number(selected_items_total) || 0,
      String(selected_items_total_human)
    ],
    err => {
      if (err) { console.error('DB insert error:', err); return res.status(500).send('DB error'); }
      res.redirect('/admin.html');
    }
  );
});

app.get('/api/requests', (_req, res) => {
  db.all(`SELECT * FROM requests ORDER BY id DESC`, (err, rows) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    res.json(rows);
  });
});

// ===== API: ТОВАРЫ =====
app.get('/api/products', (_req, res) => {
  db.all(`SELECT * FROM products ORDER BY id DESC`, (err, rows) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    res.json(rows);
  });
});

app.post('/api/products', (req, res) => {
  const now = new Date().toLocaleString('ru-RU');
  const { title = '', price = 0, image_url = '' } = req.body || {};
  db.run(
    `INSERT INTO products (created_at, title, price, image_url) VALUES (?,?,?,?)`,
    [now, String(title), Number(price) || 0, String(image_url)],
    function (err) {
      if (err) return res.status(500).json({ error: 'DB error' });
      res.json({ id: this.lastID });
    }
  );
});

app.put('/api/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const { title = '', price = 0, image_url = '' } = req.body || {};
  db.run(
    `UPDATE products SET title=?, price=?, image_url=? WHERE id=?`,
    [String(title), Number(price) || 0, String(image_url), id],
    function (err) {
      if (err) return res.status(500).json({ error: 'DB error' });
      res.json({ updated: this.changes > 0 });
    }
  );
});

app.delete('/api/products/:id', (req, res) => {
  const id = Number(req.params.id);
  db.run(`DELETE FROM products WHERE id=?`, [id], function (err) {
    if (err) return res.status(500).json({ error: 'DB error' });
    res.json({ deleted: this.changes > 0 });
  });
});

// ===== API: Загрузка изображений =====
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });
  res.json({ url: `/uploads/${req.file.filename}` });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server running at http://localhost:' + PORT));
