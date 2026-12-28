import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@libsql/client';

const tursoUrl = (process.env.TURSO_DATABASE_URL || '').trim();
const tursoToken = (process.env.TURSO_AUTH_TOKEN || '').trim();

let dbUrl = tursoUrl;
if (!dbUrl) {
  const dataDir = path.resolve(process.cwd(), 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  dbUrl = `file:${path.join(dataDir, 'sherexcheats.db').replace(/\\/g, '/')}`;
}

export const isCloudDb = Boolean(tursoUrl);

const client = createClient({
  url: dbUrl,
  authToken: tursoToken || undefined,
});

export const db = {
  async get(sql, args = []) {
    const res = await client.execute({ sql, args });
    return res.rows[0] || null;
  },
  async all(sql, args = []) {
    const res = await client.execute({ sql, args });
    return res.rows;
  },
  async run(sql, args = []) {
    return client.execute({ sql, args });
  },
};

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT,
    nickname TEXT NOT NULL,
    google_id TEXT UNIQUE,
    role TEXT NOT NULL DEFAULT 'member',
    verified INTEGER NOT NULL DEFAULT 1,
    mfa_secret TEXT,
    created_at INTEGER NOT NULL,
    last_seen_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT UNIQUE NOT NULL,
    client_info TEXT NOT NULL,
    ip TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS security_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    sku TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    game TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT NOT NULL,
    delivery TEXT NOT NULL DEFAULT 'auto',
    price_cents INTEGER NOT NULL,
    price_label TEXT NOT NULL,
    image TEXT NOT NULL,
    description TEXT NOT NULL,
    features_json TEXT NOT NULL,
    plans_json TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sku TEXT NOT NULL REFERENCES products(sku),
    plan TEXT NOT NULL,
    amount_cents INTEGER NOT NULL,
    promo_code TEXT,
    payment_method TEXT NOT NULL,
    state TEXT NOT NULL,
    license_key TEXT NOT NULL,
    license_encrypted TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    category TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    reply TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    author_name TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS releases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    tag TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS preferences (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    data_json TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS alerts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    seen INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS metrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event TEXT NOT NULL,
    path TEXT,
    created_at INTEGER NOT NULL
  )`,
];

export async function initDb() {
  if (!isCloudDb) {
    await client.execute('PRAGMA journal_mode = WAL');
  }
  await client.execute('PRAGMA foreign_keys = ON');

  for (const sql of SCHEMA_STATEMENTS) {
    await client.execute(sql);
  }

  const prodCount = await db.get('SELECT COUNT(*) AS c FROM products');
  if (Number(prodCount?.c || 0) === 0) {
    const seedProducts = [
      [
        'rob-run-cheat',
        'Sherex Rob Run · Cheat',
        'Rob Run',
        'Software',
        'available',
        'auto',
        1500,
        '1 dia',
        'assets/role-1.webp',
        'Pacote completo com ESP configurável, Assist suave, Radar e proteção anti-detecção.',
        JSON.stringify(['Aimbot / Assist com FOV e suavização', 'ESP Box, Skeleton, Distância e Itens', 'Radar 2D em tempo real', 'Loader criptografado por sessão']),
        JSON.stringify([
          { id: '1-dia', label: '1 dia', priceCents: 1500, durationDays: 1 },
          { id: '7-dias', label: '7 dias', priceCents: 4500, durationDays: 7 },
          { id: '30-dias', label: '30 dias', priceCents: 9900, durationDays: 30 },
        ]),
      ],
      [
        'rob-run-spoofer',
        'Sherex HWID Spoofer',
        'Rob Run',
        'Spoofers',
        'available',
        'auto',
        3500,
        '1 dia',
        'assets/role-2.webp',
        'Spoofer de hardware com limpeza de rastros e proteção de identificadores em nível de kernel.',
        JSON.stringify(['Spoof de Serial de Disco, MAC e SMBIOS', 'Limpeza automática de cache e logs', 'Compatível com Windows 10 e 11 x64', 'Reversível ao reiniciar']),
        JSON.stringify([
          { id: '1-dia', label: '1 dia', priceCents: 3500, durationDays: 1 },
          { id: '7-dias', label: '7 dias', priceCents: 8900, durationDays: 7 },
          { id: '30-dias', label: '30 dias', priceCents: 17900, durationDays: 30 },
        ]),
      ],
      [
        'fivem',
        'Sherex FiveM',
        'FiveM',
        'Software',
        'development',
        'auto',
        1500,
        '1 dia',
        'assets/role-0.webp',
        'Software dedicado para FiveM em fase final de validação com overlay próprio e bypass atualizado.',
        JSON.stringify(['ESP Jogadores, Veículos e Armas', 'Aim Assist humanizado', 'Visual Streamproof', 'Configurações salvas na nuvem']),
        JSON.stringify([
          { id: '1-dia', label: '1 dia', priceCents: 1500, durationDays: 1 },
          { id: '7-dias', label: '7 dias', priceCents: 4900, durationDays: 7 },
          { id: '30-dias', label: '30 dias', priceCents: 11900, durationDays: 30 },
        ]),
      ],
    ];

    for (const args of seedProducts) {
      await db.run(
        `INSERT INTO products (sku, name, game, category, status, delivery, price_cents, price_label, image, description, features_json, plans_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args
      );
    }
  }

  const relCount = await db.get('SELECT COUNT(*) AS c FROM releases');
  if (Number(relCount?.c || 0) === 0) {
    const now = Date.now();
    await db.run('INSERT INTO releases (title, body, tag, created_at) VALUES (?, ?, ?, ?)', [
      'SherexCheats v1.0 no ar',
      'Nova infraestrutura com banco persistente, sessões assinadas com HMAC e login Google OAuth.',
      'Plataforma',
      now - 3600_000,
    ]);
    await db.run('INSERT INTO releases (title, body, tag, created_at) VALUES (?, ?, ?, ?)', [
      'Sherex Rob Run · Cheat atualizado',
      'Compatibilidade confirmada com o último patch e entrega instantânea de licença criptografada.',
      'Atualização',
      now - 7200_000,
    ]);
  }
}
