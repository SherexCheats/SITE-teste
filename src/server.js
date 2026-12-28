import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { db, initDb, isCloudDb } from './db.js';
import {
  hashPassword,
  verifyPassword,
  hashToken,
  signSessionToken,
  verifySignedSessionToken,
  encryptPayload,
  generateLicenseKey,
} from './crypto.js';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const SESSION_COOKIE = 'srx_session';
const OAUTH_STATE_COOKIE = 'srx_oauth_state';

if (IS_PROD) {
  app.set('trust proxy', 1);
}

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '100kb' }));

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas requisições. Tente novamente em instantes.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas de autenticação. Aguarde alguns minutos.' },
});

const checkoutLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Limite de checkout atingido. Aguarde um minuto.' },
});

app.use('/api/', apiLimiter);
app.use('/api/identity/', authLimiter);
app.use('/api/checkout', checkoutLimiter);

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function safeReturnTo(raw, fallback = '/conta.html') {
  if (!raw || typeof raw !== 'string') return fallback;
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return fallback;
  return raw;
}

async function logSecurityEvent(userId, event) {
  await db.run('INSERT INTO security_events (user_id, event, created_at) VALUES (?, ?, ?)', [
    userId,
    event,
    Date.now(),
  ]);
}

async function createSession(req, res, userId, remember = true) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const ttlMs = (remember ? 30 : 1) * 24 * 60 * 60 * 1000;
  const now = Date.now();
  const expiresAt = now + ttlMs;
  const ua = (req.get('user-agent') || 'Navegador').slice(0, 120);
  const clientInfo = ua.includes('Chrome')
    ? 'Chrome'
    : ua.includes('Firefox')
      ? 'Firefox'
      : ua.includes('Edge')
        ? 'Edge'
        : 'Web';

  await db.run(
    'INSERT INTO sessions (id, user_id, token_hash, client_info, ip, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [crypto.randomUUID(), userId, tokenHash, clientInfo, req.ip || '127.0.0.1', expiresAt, now]
  );

  res.cookie(SESSION_COOKIE, signSessionToken(rawToken), {
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PROD,
    maxAge: ttlMs,
    path: '/',
  });
}

app.use(
  asyncHandler(async (req, _res, next) => {
    req.user = null;
    req.sessionId = null;

    const cookieVal = req.cookies?.[SESSION_COOKIE];
    const rawToken = verifySignedSessionToken(cookieVal);
    if (!rawToken) return next();

    const tokenHash = hashToken(rawToken);
    const row = await db.get(
      `SELECT s.id AS session_id, s.expires_at, u.id, u.email, u.nickname, u.google_id, u.role, u.verified, u.mfa_secret, u.created_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
      [tokenHash]
    );

    if (!row || Number(row.expires_at) < Date.now()) {
      if (row) await db.run('DELETE FROM sessions WHERE id = ?', [row.session_id]);
      return next();
    }

    req.user = row;
    req.sessionId = row.session_id;
    await db.run('UPDATE users SET last_seen_at = ? WHERE id = ?', [Date.now(), row.id]);
    next();
  })
);

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Sessão expirada ou não autenticada.' });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Sessão expirada ou não autenticada.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Acesso restrito ao administrador.' });
  }
  next();
}

function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

// --- Identity & Auth API ---

app.get('/api/identity/options', (_req, res) => {
  res.json({
    email: true,
    google: googleConfigured() || process.env.ALLOW_DEV_GOOGLE_OAUTH === 'true',
    googleConfigured: googleConfigured(),
    register: true,
  });
});

app.post(
  '/api/identity/register',
  asyncHandler(async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const nextUrl = safeReturnTo(req.body?.next, '/conta.html');

    if (!email || !email.includes('@') || email.length > 80) {
      return res.status(400).json({ error: 'Informe um e-mail válido.' });
    }
    if (password.length < 12 || password.length > 256) {
      return res.status(400).json({ error: 'A senha precisa ter pelo menos 12 caracteres.' });
    }

    const existing = await db.get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(409).json({ error: 'Este e-mail já está cadastrado.' });
    }

    const id = crypto.randomUUID();
    const nickname = email.split('@')[0].slice(0, 24) || 'membro';
    const now = Date.now();
    const adminExists = await db.get("SELECT 1 AS ok FROM users WHERE role = 'admin' LIMIT 1");
    const isConfiguredAdmin = process.env.ADMIN_EMAIL && email === process.env.ADMIN_EMAIL.trim().toLowerCase();
    const role = !adminExists || isConfiguredAdmin ? 'admin' : 'member';

    await db.run(
      'INSERT INTO users (id, email, password_hash, nickname, role, verified, created_at, last_seen_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)',
      [id, email, hashPassword(password), nickname, role, now, now]
    );

    await db.run('INSERT INTO alerts (id, user_id, title, body, seen, created_at) VALUES (?, ?, ?, ?, 0, ?)', [
      crypto.randomUUID(),
      id,
      'Bem-vindo à SherexCheats',
      'Sua conta foi criada e protegida com sessão criptografada.',
      now,
    ]);

    await logSecurityEvent(id, 'account.verified');
    await createSession(req, res, id, true);
    await logSecurityEvent(id, 'login.success');

    res.status(201).json({ ok: true, next: nextUrl });
  })
);

app.post(
  '/api/identity/login',
  asyncHandler(async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const remember = Boolean(req.body?.remember);
    const nextUrl = safeReturnTo(req.body?.next, '/conta.html');

    const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
    if (!user || !user.password_hash || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'E-mail ou senha inválidos.' });
    }

    await createSession(req, res, user.id, remember);
    await logSecurityEvent(user.id, 'login.success');
    res.json({ ok: true, next: nextUrl });
  })
);

app.post('/api/identity/google', (req, res) => {
  const nextUrl = safeReturnTo(req.body?.next, '/conta.html');
  const state = crypto.randomBytes(24).toString('base64url');
  res.cookie(OAUTH_STATE_COOKIE, JSON.stringify({ state, nextUrl }), {
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PROD,
    maxAge: 10 * 60 * 1000,
    path: '/',
  });

  if (googleConfigured()) {
    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      redirect_uri: process.env.GOOGLE_CALLBACK_URL || `${process.env.BASE_URL || 'http://localhost:3000'}/api/identity/google/callback`,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    });
    return res.json({ next: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` });
  }

  if (process.env.ALLOW_DEV_GOOGLE_OAUTH === 'true' && !IS_PROD) {
    return res.json({ next: `/api/identity/google/dev-login?state=${encodeURIComponent(state)}` });
  }

  res.status(503).json({ error: 'Google OAuth não configurado no servidor.' });
});

app.get(
  '/api/identity/google/dev-login',
  asyncHandler(async (req, res) => {
    if (process.env.ALLOW_DEV_GOOGLE_OAUTH !== 'true' || IS_PROD) {
      return res.status(404).send('Not found');
    }
    const stateCookie = req.cookies?.[OAUTH_STATE_COOKIE];
    let parsed = null;
    try {
      parsed = stateCookie ? JSON.parse(stateCookie) : null;
    } catch {
      parsed = null;
    }
    if (!parsed || parsed.state !== req.query.state) {
      return res.redirect('/login.html?erro=google');
    }

    const email = 'usuario.google@gmail.com';
    const googleId = 'dev-google-1001';
    let user = await db.get('SELECT * FROM users WHERE google_id = ? OR email = ?', [googleId, email]);
    const now = Date.now();
    if (!user) {
      const id = crypto.randomUUID();
      await db.run(
        'INSERT INTO users (id, email, nickname, google_id, role, verified, created_at, last_seen_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)',
        [id, email, 'SherexGoogle', googleId, 'member', now, now]
      );
      user = await db.get('SELECT * FROM users WHERE id = ?', [id]);
    }

    res.clearCookie(OAUTH_STATE_COOKIE, { path: '/' });
    await createSession(req, res, user.id, true);
    await logSecurityEvent(user.id, 'login.success');
    res.redirect(safeReturnTo(parsed.nextUrl, '/conta.html'));
  })
);

app.get(
  '/api/identity/google/callback',
  asyncHandler(async (req, res) => {
    if (!googleConfigured()) return res.redirect('/login.html?erro=google');

    const code = String(req.query.code || '');
    const state = String(req.query.state || '');
    let parsed = null;
    try {
      parsed = req.cookies?.[OAUTH_STATE_COOKIE] ? JSON.parse(req.cookies[OAUTH_STATE_COOKIE]) : null;
    } catch {
      parsed = null;
    }

    if (!code || !parsed || parsed.state !== state) {
      return res.redirect('/login.html?erro=google');
    }

    try {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: process.env.GOOGLE_CLIENT_ID,
          client_secret: process.env.GOOGLE_CLIENT_SECRET,
          redirect_uri: process.env.GOOGLE_CALLBACK_URL || `${process.env.BASE_URL || 'http://localhost:3000'}/api/identity/google/callback`,
          grant_type: 'authorization_code',
        }),
      });
      const tokenData = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.access_token) {
        return res.redirect('/login.html?erro=google');
      }

      const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const profile = await userRes.json();
      if (!userRes.ok || !profile.email) {
        return res.redirect('/login.html?erro=google');
      }

      const email = String(profile.email).toLowerCase();
      const googleId = String(profile.sub);
      let user = await db.get('SELECT * FROM users WHERE google_id = ? OR email = ?', [googleId, email]);
      const now = Date.now();
      if (!user) {
        const id = crypto.randomUUID();
        const nick = String(profile.name || email.split('@')[0]).slice(0, 24);
        const adminExists = await db.get("SELECT 1 AS ok FROM users WHERE role = 'admin' LIMIT 1");
        const role = !adminExists ? 'admin' : 'member';
        await db.run(
          'INSERT INTO users (id, email, nickname, google_id, role, verified, created_at, last_seen_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)',
          [id, email, nick, googleId, role, now, now]
        );
        user = await db.get('SELECT * FROM users WHERE id = ?', [id]);
      } else if (!user.google_id) {
        await db.run('UPDATE users SET google_id = ? WHERE id = ?', [googleId, user.id]);
      }

      res.clearCookie(OAUTH_STATE_COOKIE, { path: '/' });
      await createSession(req, res, user.id, true);
      await logSecurityEvent(user.id, 'login.success');
      res.redirect(safeReturnTo(parsed.nextUrl, '/conta.html'));
    } catch {
      res.redirect('/login.html?erro=google');
    }
  })
);

app.post(
  '/api/identity/logout',
  asyncHandler(async (req, res) => {
    if (req.sessionId && req.user) {
      await db.run('DELETE FROM sessions WHERE id = ?', [req.sessionId]);
      await logSecurityEvent(req.user.id, 'logout');
    }
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    res.json({ next: '/login.html' });
  })
);

app.get(
  '/api/identity/sessions',
  requireAuth,
  asyncHandler(async (req, res) => {
    const sessions = (
      await db.all(
        'SELECT id, client_info, expires_at FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY created_at DESC',
        [req.user.id, Date.now()]
      )
    ).map((s) => ({
      client: s.client_info,
      current: s.id === req.sessionId,
      expires: Number(s.expires_at),
    }));

    const history = await db.all(
      'SELECT event, created_at AS time FROM security_events WHERE user_id = ? ORDER BY id DESC LIMIT 15',
      [req.user.id]
    );

    res.json({
      sessions,
      history,
      mfa: Boolean(req.user.mfa_secret),
    });
  })
);

app.post(
  '/api/identity/other-sessions',
  requireAuth,
  asyncHandler(async (req, res) => {
    await db.run('DELETE FROM sessions WHERE user_id = ? AND id != ?', [req.user.id, req.sessionId]);
    await logSecurityEvent(req.user.id, 'sessions.others.closed');
    res.json({ ok: true });
  })
);

app.post(
  '/api/identity/revoke',
  requireAuth,
  asyncHandler(async (req, res) => {
    await db.run('DELETE FROM sessions WHERE user_id = ?', [req.user.id]);
    await logSecurityEvent(req.user.id, 'revoke');
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    res.json({ next: '/login.html' });
  })
);

app.post('/api/identity/recover', (_req, res) => {
  res.json({ ok: true, message: 'Se o e-mail existir, enviamos as instruções de recuperação.' });
});

app.post('/api/identity/resend', (_req, res) => {
  res.json({ ok: true, message: 'Confirmação reenviada.' });
});

// --- Store, Presence & Community API ---

app.get(
  '/api/health',
  asyncHandler(async (_req, res) => {
    const row = await db.get('SELECT 1 AS ok');
    res.json({
      ok: Boolean(row?.ok),
      db: isCloudDb ? 'turso-libsql' : 'sqlite-local',
      auth: true,
      time: Date.now(),
    });
  })
);

async function presencePayload() {
  const now = Date.now();
  const total = Number((await db.get('SELECT COUNT(*) AS c FROM users'))?.c || 0);
  const online = Number((await db.get('SELECT COUNT(*) AS c FROM users WHERE last_seen_at > ?', [now - 5 * 60 * 1000]))?.c || 0);
  const offline = Math.max(0, total - online);
  return { total, online, offline, releaseAlert: false };
}

app.get(
  '/api/presence',
  asyncHandler(async (_req, res) => {
    res.json(await presencePayload());
  })
);

app.post(
  '/api/presence',
  asyncHandler(async (req, res) => {
    if (req.user) {
      await db.run('UPDATE users SET last_seen_at = ? WHERE id = ?', [Date.now(), req.user.id]);
    }
    res.json(await presencePayload());
  })
);

app.get(
  '/api/releases',
  asyncHandler(async (_req, res) => {
    const items = await db.all('SELECT id, title, body, tag, created_at AS time FROM releases ORDER BY id DESC LIMIT 20');
    res.json({ items });
  })
);

app.get(
  '/api/products',
  asyncHandler(async (_req, res) => {
    const rows = await db.all('SELECT * FROM products');
    res.json({
      products: rows.map((r) => ({
        sku: r.sku,
        name: r.name,
        game: r.game,
        category: r.category,
        status: r.status,
        delivery: r.delivery,
        price: Number(r.price_cents) / 100,
        priceLabel: r.price_label,
        image: r.image,
        description: r.description,
        features: JSON.parse(r.features_json),
        plans: JSON.parse(r.plans_json),
      })),
    });
  })
);

app.get(
  '/api/products/:sku',
  asyncHandler(async (req, res) => {
    const r = await db.get('SELECT * FROM products WHERE sku = ?', [req.params.sku]);
    if (!r) return res.status(404).json({ error: 'Programa não encontrado.' });
    res.json({
      sku: r.sku,
      name: r.name,
      game: r.game,
      category: r.category,
      status: r.status,
      delivery: r.delivery,
      price: Number(r.price_cents) / 100,
      priceLabel: r.price_label,
      image: r.image,
      description: r.description,
      features: JSON.parse(r.features_json),
      plans: JSON.parse(r.plans_json),
    });
  })
);

app.post(
  '/api/metrics',
  asyncHandler(async (req, res) => {
    const event = String(req.body?.event || 'pageview').slice(0, 64);
    const reqPath = String(req.body?.path || '/').slice(0, 128);
    await db.run('INSERT INTO metrics (event, path, created_at) VALUES (?, ?, ?)', [event, reqPath, Date.now()]);
    res.status(204).end();
  })
);

app.get(
  '/api/alerts',
  asyncHandler(async (req, res) => {
    if (!req.user) return res.json({ items: [], unread: 0 });
    const items = await db.all(
      'SELECT id, title, body, seen, created_at AS time FROM alerts WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );
    res.json({ items, unread: items.filter((i) => !i.seen).length });
  })
);

app.post(
  '/api/alerts',
  requireAuth,
  asyncHandler(async (req, res) => {
    const seenIds = Array.isArray(req.body?.seen) ? req.body.seen : [];
    for (const id of seenIds) {
      await db.run('UPDATE alerts SET seen = 1 WHERE id = ? AND user_id = ?', [String(id), req.user.id]);
    }
    const items = await db.all(
      'SELECT id, title, body, seen, created_at AS time FROM alerts WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );
    res.json({ items, unread: items.filter((i) => !i.seen).length });
  })
);

app.get(
  '/api/account',
  requireAuth,
  asyncHandler(async (req, res) => {
    const orders = await db.all(
      `SELECT o.*, p.name AS product_name, p.game
       FROM orders o
       JOIN products p ON p.sku = o.sku
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );

    res.json({
      profile: {
        id: req.user.id,
        email: req.user.email,
        nickname: req.user.nickname,
        role: req.user.role,
        googleLinked: Boolean(req.user.google_id),
        discordEnabled: false,
      },
      orders: orders.map((o) => ({
        id: o.id,
        sku: o.sku,
        productName: o.product_name,
        game: o.game,
        plan: o.plan,
        amount: Number(o.amount_cents) / 100,
        paymentMethod: o.payment_method,
        state: o.state,
        licenseKey: o.license_key,
        expires: Number(o.expires_at),
        createdAt: Number(o.created_at),
      })),
      partner: false,
      withdrawEnabled: false,
    });
  })
);

app.post(
  '/api/profile',
  requireAuth,
  asyncHandler(async (req, res) => {
    const nickname = String(req.body?.nickname || '').trim().slice(0, 24);
    if (nickname.length < 2) return res.status(400).json({ error: 'Apelido deve ter ao menos 2 caracteres.' });
    await db.run('UPDATE users SET nickname = ? WHERE id = ?', [nickname, req.user.id]);
    await logSecurityEvent(req.user.id, 'profile.changed');
    res.json({ ok: true, nickname });
  })
);

app.get(
  '/api/preferences',
  asyncHandler(async (req, res) => {
    if (!req.user) return res.json({ avatar: 0, style: {}, following: [] });
    const row = await db.get('SELECT data_json FROM preferences WHERE user_id = ?', [req.user.id]);
    res.json(row ? JSON.parse(row.data_json) : { avatar: 0, style: {}, following: [] });
  })
);

app.post(
  '/api/preferences',
  requireAuth,
  asyncHandler(async (req, res) => {
    const row = await db.get('SELECT data_json FROM preferences WHERE user_id = ?', [req.user.id]);
    const current = row ? JSON.parse(row.data_json) : { avatar: 0, style: {}, following: [] };
    const merged = { ...current, ...req.body };
    await db.run(
      'INSERT INTO preferences (user_id, data_json) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET data_json = excluded.data_json',
      [req.user.id, JSON.stringify(merged)]
    );
    res.json(merged);
  })
);

app.post(
  '/api/checkout',
  requireAuth,
  asyncHandler(async (req, res) => {
    const sku = String(req.body?.sku || '');
    const planId = String(req.body?.plan || '1-dia');
    const promoCode = String(req.body?.promo || '').trim().toUpperCase();
    const paymentMethod = String(req.body?.method || 'pix').toLowerCase();

    const product = await db.get('SELECT * FROM products WHERE sku = ?', [sku]);
    if (!product) return res.status(404).json({ error: 'Produto não encontrado.' });

    const plans = JSON.parse(product.plans_json);
    const selectedPlan = plans.find((p) => p.id === planId) || plans[0];
    let amountCents = selectedPlan.priceCents;

    if (promoCode === 'SHEREX10') {
      amountCents = Math.round(amountCents * 0.9);
    }

    const orderId = crypto.randomUUID();
    const now = Date.now();
    const expiresAt = now + selectedPlan.durationDays * 24 * 60 * 60 * 1000;
    const licenseKey = generateLicenseKey('SRX');
    const licenseEncrypted = encryptPayload({
      orderId,
      userId: req.user.id,
      sku: product.sku,
      plan: selectedPlan.id,
      licenseKey,
      expiresAt,
    });

    const mpToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
    if (mpToken) {
      const baseUrl = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
      try {
        const mpRes = await fetch('https://api.mercadopago.com/checkout/preferences', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${mpToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            external_reference: orderId,
            items: [
              {
                id: product.sku,
                title: `${product.name} (${selectedPlan.label})`,
                quantity: 1,
                currency_id: 'BRL',
                unit_price: Number((amountCents / 100).toFixed(2)),
              },
            ],
            payer: { email: req.user.email },
            notification_url: `${baseUrl}/api/webhooks/mercadopago`,
            back_urls: {
              success: `${baseUrl}/conta.html?pedido=${orderId}`,
              pending: `${baseUrl}/conta.html?pedido=${orderId}`,
              failure: `${baseUrl}/programa.html?sku=${encodeURIComponent(product.sku)}`,
            },
            auto_return: 'approved',
          }),
        });
        const mpData = await mpRes.json();
        if (!mpRes.ok || !mpData.init_point) {
          return res.status(502).json({ error: 'Falha ao iniciar pagamento no Mercado Pago.' });
        }

        await db.run(
          `INSERT INTO orders (id, user_id, sku, plan, amount_cents, promo_code, payment_method, state, license_key, license_encrypted, expires_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [orderId, req.user.id, product.sku, selectedPlan.id, amountCents, promoCode || null, paymentMethod, 'pending', licenseKey, licenseEncrypted, expiresAt, now]
        );

        return res.status(201).json({
          ok: true,
          orderId,
          state: 'pending',
          amount: amountCents / 100,
          next: mpData.init_point,
        });
      } catch {
        return res.status(502).json({ error: 'Erro de comunicação com o Mercado Pago.' });
      }
    }

    await db.run(
      `INSERT INTO orders (id, user_id, sku, plan, amount_cents, promo_code, payment_method, state, license_key, license_encrypted, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [orderId, req.user.id, product.sku, selectedPlan.id, amountCents, promoCode || null, paymentMethod, 'paid', licenseKey, licenseEncrypted, expiresAt, now]
    );

    await db.run('INSERT INTO alerts (id, user_id, title, body, seen, created_at) VALUES (?, ?, ?, ?, 0, ?)', [
      crypto.randomUUID(),
      req.user.id,
      `Licença liberada: ${product.name}`,
      `Chave ${licenseKey} gerada e criptografada na sua conta.`,
      now,
    ]);

    res.status(201).json({
      ok: true,
      orderId,
      state: 'paid',
      amount: amountCents / 100,
      licenseKey,
      next: '/conta.html',
    });
  })
);

app.post(
  '/api/webhooks/mercadopago',
  asyncHandler(async (req, res) => {
    const mpToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
    const paymentId = req.body?.data?.id || req.query?.['data.id'] || req.query?.id;
    if (!mpToken || !paymentId) {
      return res.status(200).json({ received: true });
    }

    try {
      const payRes = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(String(paymentId))}`, {
        headers: { Authorization: `Bearer ${mpToken}` },
      });
      const pay = await payRes.json();
      if (payRes.ok && pay.status === 'approved' && pay.external_reference) {
        const order = await db.get('SELECT * FROM orders WHERE id = ?', [String(pay.external_reference)]);
        if (order && order.state !== 'paid') {
          await db.run("UPDATE orders SET state = 'paid' WHERE id = ?", [order.id]);
          await db.run('INSERT INTO alerts (id, user_id, title, body, seen, created_at) VALUES (?, ?, ?, ?, 0, ?)', [
            crypto.randomUUID(),
            order.user_id,
            'Pagamento aprovado!',
            `Sua licença ${order.license_key} foi liberada na sua conta.`,
            Date.now(),
          ]);
        }
      }
    } catch {
      // Ack webhook
    }
    res.status(200).json({ received: true });
  })
);

app.post(
  '/api/orders/:id/sync',
  requireAuth,
  asyncHandler(async (req, res) => {
    const order = await db.get('SELECT id, state, license_key, expires_at FROM orders WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);
    if (!order) return res.status(404).json({ error: 'Pedido não encontrado.' });
    res.json(order);
  })
);

app.get(
  '/api/tickets',
  requireAuth,
  asyncHandler(async (req, res) => {
    const tickets = await db.all(
      'SELECT id, subject, category, message, status, reply, created_at, updated_at FROM tickets WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json({ tickets });
  })
);

app.post(
  '/api/tickets',
  requireAuth,
  asyncHandler(async (req, res) => {
    const subject = String(req.body?.subject || '').trim().slice(0, 100);
    const category = String(req.body?.category || 'Suporte').trim().slice(0, 40);
    const message = String(req.body?.message || '').trim().slice(0, 2000);

    if (subject.length < 3 || message.length < 5) {
      return res.status(400).json({ error: 'Preencha assunto e mensagem.' });
    }

    const id = crypto.randomUUID();
    const now = Date.now();
    await db.run(
      'INSERT INTO tickets (id, user_id, subject, category, message, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, req.user.id, subject, category, message, 'open', now, now]
    );

    res.status(201).json({ ok: true, id });
  })
);

app.get(
  '/api/chat',
  asyncHandler(async (_req, res) => {
    const messages = (
      await db.all('SELECT id, author_name, message, created_at FROM chat_messages ORDER BY id DESC LIMIT 40')
    ).reverse();
    res.json({ messages });
  })
);

app.post(
  '/api/chat',
  requireAuth,
  asyncHandler(async (req, res) => {
    const message = String(req.body?.message || '').trim().slice(0, 400);
    if (!message) return res.status(400).json({ error: 'Mensagem vazia.' });
    await db.run('INSERT INTO chat_messages (user_id, author_name, message, created_at) VALUES (?, ?, ?, ?)', [
      req.user.id,
      req.user.nickname,
      message,
      Date.now(),
    ]);
    res.status(201).json({ ok: true });
  })
);

// --- Admin API ---

app.get(
  '/api/admin/overview',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const products = (await db.all('SELECT * FROM products')).map((r) => ({
      sku: r.sku,
      name: r.name,
      game: r.game,
      category: r.category,
      status: r.status,
      delivery: r.delivery,
      price: Number(r.price_cents) / 100,
      priceLabel: r.price_label,
      image: r.image,
      description: r.description,
      features: JSON.parse(r.features_json),
      plans: JSON.parse(r.plans_json),
    }));
    const orders = await db.all(
      `SELECT o.id, o.sku, o.plan, o.amount_cents, o.state, o.license_key, o.created_at, u.email
       FROM orders o JOIN users u ON u.id = o.user_id ORDER BY o.created_at DESC LIMIT 30`
    );
    res.json({ products, orders });
  })
);

app.post(
  '/api/admin/products',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const sku = String(req.body?.sku || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-');
    const name = String(req.body?.name || '').trim().slice(0, 80);
    const game = String(req.body?.game || '').trim().slice(0, 60);
    const category = String(req.body?.category || 'Software').trim().slice(0, 40);
    const status = ['available', 'development', 'maintenance'].includes(req.body?.status)
      ? req.body.status
      : 'available';
    const image = String(req.body?.image || 'assets/role-1.webp').trim();
    const description = String(req.body?.description || '').trim().slice(0, 500);
    const features = Array.isArray(req.body?.features)
      ? req.body.features.map((f) => String(f).trim()).filter(Boolean)
      : String(req.body?.features || '')
          .split('\n')
          .map((f) => f.trim())
          .filter(Boolean);

    const p1 = Math.max(100, Math.round(Number(req.body?.price1 || 15) * 100));
    const p7 = Math.max(100, Math.round(Number(req.body?.price7 || 45) * 100));
    const p30 = Math.max(100, Math.round(Number(req.body?.price30 || 99) * 100));
    const plans = [
      { id: '1-dia', label: '1 dia', priceCents: p1, durationDays: 1 },
      { id: '7-dias', label: '7 dias', priceCents: p7, durationDays: 7 },
      { id: '30-dias', label: '30 dias', priceCents: p30, durationDays: 30 },
    ];

    if (!sku || !name || !game) {
      return res.status(400).json({ error: 'Preencha SKU, nome e jogo.' });
    }

    await db.run(
      `INSERT INTO products (sku, name, game, category, status, delivery, price_cents, price_label, image, description, features_json, plans_json)
       VALUES (?, ?, ?, ?, ?, 'auto', ?, '1 dia', ?, ?, ?, ?)
       ON CONFLICT(sku) DO UPDATE SET
         name = excluded.name,
         game = excluded.game,
         category = excluded.category,
         status = excluded.status,
         price_cents = excluded.price_cents,
         image = excluded.image,
         description = excluded.description,
         features_json = excluded.features_json,
         plans_json = excluded.plans_json`,
      [sku, name, game, category, status, p1, image, description, JSON.stringify(features), JSON.stringify(plans)]
    );

    res.status(201).json({ ok: true, sku });
  })
);

app.delete(
  '/api/admin/products/:sku',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const sku = String(req.params.sku || '');
    const hasOrders = await db.get('SELECT 1 AS ok FROM orders WHERE sku = ? LIMIT 1', [sku]);
    if (hasOrders) {
      await db.run("UPDATE products SET status = 'maintenance' WHERE sku = ?", [sku]);
      return res.json({ ok: true, archived: true });
    }
    await db.run('DELETE FROM products WHERE sku = ?', [sku]);
    res.json({ ok: true });
  })
);

// Dynamic catalog config so loja.html & index.html always reflect DB products
app.get(
  '/config.js',
  asyncHandler(async (_req, res) => {
    const rows = await db.all('SELECT * FROM products');
    const payload = {
      name: 'SherexCheats',
      products: rows.map((r) => ({
        id: r.sku,
        name: r.name,
        game: r.game,
        category: r.category,
        image: r.image,
        status: r.status,
        delivery: r.delivery,
        price: Number(r.price_cents) / 100,
        priceLabel: r.price_label,
      })),
      settings: {
        accent: '#a68acb',
        sales: true,
        maintenance: false,
        inviteOnly: false,
        notice: '',
        supportUrl: 'suporte.html',
        banner: '',
        logo: '',
        social: '',
        signature: '',
        pix: true,
        card: true,
        commission_bps: 0,
      },
      supportUrl: 'suporte.html',
    };
    res.type('application/javascript; charset=utf-8').send(`window.NOVAK=${JSON.stringify(payload)};`);
  })
);

// --- Auth-Gated HTML Pages ---
for (const protectedPage of ['/conta.html', '/suporte.html', '/admin.html']) {
  app.get(protectedPage, (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!req.user) {
      return res.redirect(`/login.html?return_to=${encodeURIComponent(protectedPage)}`);
    }
    next();
  });
}

app.use(express.static(path.resolve(process.cwd(), 'public'), { extensions: ['html'] }));

app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Endpoint não encontrado.' });
  }
  res.status(404).sendFile(path.resolve(process.cwd(), 'public', 'index.html'));
});

app.use((err, req, res, _next) => {
  console.error(err);
  if (req.path.startsWith('/api/')) {
    return res.status(500).json({ error: 'Erro interno do servidor.' });
  }
  res.status(500).send('Erro interno do servidor.');
});

await initDb();
app.listen(PORT, () => {
  console.log(`SherexCheats rodando em http://localhost:${PORT} (${isCloudDb ? 'Turso Cloud DB' : 'SQLite local'})`);
});
