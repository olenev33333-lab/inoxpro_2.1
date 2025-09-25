import Database from 'better-sqlite3';
import { nanoid } from 'nanoid';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const db = new Database(path.join(__dirname, '..', '..', 'data.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS skus (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT UNIQUE,
    description TEXT,
    specs TEXT,
    category TEXT,
    image TEXT,
    price INTEGER NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT
  );
`);

db.exec('DELETE FROM skus;');
const stmt = db.prepare('INSERT INTO skus (id,title,slug,description,specs,category,image,price,active,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)');
const now = new Date().toISOString();

const items = [
  {
    title: '600×400×1800 мм',
    slug: '600x400x1800',
    description: 'Компактный премиум-стеллаж из AISI 304 с нагрузкой до 220 кг на полку.',
    specs: '4 полки • AISI 304 • до 220 кг/полка',
    category: 'Кухня/склад',
    image: '',
    price: 39900,
  },
  {
    title: '800×500×1800 мм',
    slug: '800x500x1800',
    description: 'Универсальная модель для кухни и склада, сборка 10 минут.',
    specs: '5 полок • AISI 304 • до 250 кг/полка',
    category: 'Кухня/склад',
    image: '',
    price: 49900,
  },
  {
    title: '1000×500×2000 мм',
    slug: '1000x500x2000',
    description: 'Повышенная грузоподъёмность и стабильность хранения.',
    specs: '5 полок • AISI 304 • до 250 кг/полка',
    category: 'Склад',
    image: '',
    price: 59900,
  },
];
items.forEach(x=> stmt.run(nanoid(), x.title, x.slug, x.description, x.specs, x.category, x.image, x.price, 1, now));

console.log('Seeded SKUs for Инокс Про');
