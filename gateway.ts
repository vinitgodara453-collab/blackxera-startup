import express, { Express } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const STORE_PATH = process.env.VERCEL
  ? '/tmp/.apihub_store.json'
  : path.join(process.cwd(), '.apihub_store.json');

export interface KeyRecord {
  id: string;
  key: string;
  label: string;
  category: string;
  customApiId?: string;
  rateLimitPerDay: number;
  usedToday: number;
  totalRequests: number;
  expiresAt: number | null;
  status: string;
  createdAt: number;
}

export interface CustomApiRecord {
  id: string;
  name: string;
  category: string;
  targetUrl: string;
  method: string;
  active: boolean;
}

export interface PendingTelegramDelivery {
  orderId: string;
  productTitle: string;
  buyerTarget: string;
  vaultChatId: string;
  messageIds: string[];
  credentialText: string;
  status: 'pending' | 'sent';
  createdAt: number;
}

export interface StartupAccountRecord {
  id: string;
  name: string;
  gmail: string;
  telegramId: string;
  passwordHash: string;
  joinedAt: string;
  lastLoginAt: string;
  createdTimestamp: number;
}

export interface StartupPurchaseRecord {
  orderId: string;
  buyerName: string;
  buyerGmail: string;
  buyerTelegram: string;
  appFocus: string;
  utr: string;
  amountInr: number;
  status: 'verified' | 'pending' | 'revoked';
  deliveredDirect: boolean;
  claimDeepLink?: string;
  createdAt: string;
  timestamp: number;
}

export interface HubStore {
  keys: KeyRecord[];
  customApis: CustomApiRecord[];
  pendingDeliveries?: PendingTelegramDelivery[];
  startupUsers?: StartupAccountRecord[];
  startupOrders?: StartupPurchaseRecord[];
  settings: {
    brandName: string;
    ownerHandle: string;
    telegramUrl: string;
    masterPassword: string;
    maintenanceMode: boolean;
    publicLookupEnabled: boolean;
  };
}

const DEFAULT_STORE: HubStore = {
  keys: [],
  customApis: [],
  pendingDeliveries: [],
  startupUsers: [],
  startupOrders: [],
  settings: {
    brandName: 'BlackXera Startup',
    ownerHandle: '@DEVELOPERxEra',
    telegramUrl: 'https://t.me/DEVELOPERxEra',
    masterPassword: process.env.ADMIN_PASSWORD || 'admin123',
    maintenanceMode: false,
    publicLookupEnabled: true,
  },
};

function readStore(): HubStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      return JSON.parse(raw) as HubStore;
    }
  } catch {
    // ignore corrupted store
  }
  return structuredClone(DEFAULT_STORE);
}

function writeStore(data: HubStore): void {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    // ignore write failures in read-only containers
  }
}

function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function registerGatewayRoutes(app: Express): void {
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const store = readStore();
    res.json({
      ok: true,
      service: store.settings.brandName || 'Xera API Hub',
      maintenanceMode: store.settings.maintenanceMode,
      activeKeys: store.keys.filter((k) => k.status === 'active').length,
      timestamp: Date.now(),
    });
  });

  app.post('/api/auth/verify', (req, res) => {
    const { password } = req.body as { password?: string };
    const store = readStore();
    const expected = store.settings.masterPassword || 'admin123';
    if (typeof password === 'string' && password === expected) {
      res.json({ ok: true });
      return;
    }
    res.status(401).json({ ok: false, error: 'Invalid master password' });
  });

  app.post('/api/sync', (req, res) => {
    const body = req.body as Partial<HubStore>;
    const current = readStore();
    const updated: HubStore = {
      keys: Array.isArray(body.keys) ? body.keys : current.keys,
      customApis: Array.isArray(body.customApis) ? body.customApis : current.customApis,
      settings: body.settings ? { ...current.settings, ...body.settings } : current.settings,
    };
    writeStore(updated);
    res.json({ ok: true, syncedKeys: updated.keys.length });
  });

  app.post('/api/test-endpoint', async (req, res) => {
    const { key, category, query, targetUrl } = req.body as {
      key?: string;
      category?: string;
      query?: string;
      targetUrl?: string;
    };
    const started = Date.now();
    const cleanQuery = encodeURIComponent((query || 'sample').trim());

    if (targetUrl) {
      const resolvedUrl = targetUrl
        .replace(/\{query\}/gi, cleanQuery)
        .replace(/\{q\}/gi, cleanQuery)
        .replace(/\{number\}/gi, cleanQuery);

      if (!isSafeExternalUrl(resolvedUrl)) {
        res.status(400).json({
          ok: false,
          status: 400,
          latencyMs: Date.now() - started,
          url: resolvedUrl,
          payload: { error: 'Blocked or invalid upstream URL (only public http/https URLs allowed).' },
        });
        return;
      }

      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7000);
        const upstreamRes = await fetch(resolvedUrl, { signal: controller.signal });
        clearTimeout(timer);
        const text = await upstreamRes.text();
        let parsedPayload: unknown = text;
        try {
          parsedPayload = JSON.parse(text);
        } catch {
          // keep text payload
        }
        res.json({
          ok: upstreamRes.ok,
          status: upstreamRes.status,
          latencyMs: Date.now() - started,
          url: resolvedUrl,
          payload: parsedPayload,
        });
        return;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Upstream fetch error';
        res.status(502).json({
          ok: false,
          status: 502,
          latencyMs: Date.now() - started,
          url: resolvedUrl,
          payload: { error: msg },
        });
        return;
      }
    }

    res.json({
      ok: true,
      status: 200,
      latencyMs: Date.now() - started,
      url: `/api/v1/query?key=${encodeURIComponent(key || 'demo')}&type=${encodeURIComponent(category || 'number')}&q=${cleanQuery}`,
      payload: {
        success: true,
        gateway: 'Xera API Hub Gateway',
        category: category || 'number',
        query: query || 'sample',
        keyStatus: 'active',
        timestamp: new Date().toISOString(),
        note: 'Attach an Upstream Custom API URL to proxy live third-party JSON responses.',
      },
    });
  });

  app.get('/api/v1/query', async (req, res) => {
    const keyParam = String(req.query.key || '').trim();
    const qParam = String(req.query.q || req.query.query || '').trim();
    const typeParam = String(req.query.type || 'number').trim();

    const store = readStore();
    if (store.settings.maintenanceMode) {
      res.status(503).json({ ok: false, error: 'Gateway is in maintenance mode' });
      return;
    }

    const foundKey = store.keys.find((k) => k.key === keyParam);
    if (!foundKey) {
      res.status(401).json({ ok: false, error: 'Invalid API key' });
      return;
    }
    if (foundKey.status === 'paused') {
      res.status(403).json({ ok: false, error: 'API key is paused' });
      return;
    }
    if (foundKey.status === 'expired' || (foundKey.expiresAt && Date.now() > foundKey.expiresAt)) {
      res.status(403).json({ ok: false, error: 'API key has expired' });
      return;
    }
    if (foundKey.rateLimitPerDay > 0 && foundKey.usedToday >= foundKey.rateLimitPerDay) {
      res.status(429).json({ ok: false, error: 'Daily rate limit exceeded' });
      return;
    }

    foundKey.usedToday += 1;
    foundKey.totalRequests += 1;
    writeStore(store);

    const linkedApi = foundKey.customApiId
      ? store.customApis.find((a) => a.id === foundKey.customApiId && a.active)
      : undefined;

    if (linkedApi && isSafeExternalUrl(linkedApi.targetUrl)) {
      const target = linkedApi.targetUrl
        .replace(/\{query\}/gi, encodeURIComponent(qParam))
        .replace(/\{q\}/gi, encodeURIComponent(qParam))
        .replace(/\{number\}/gi, encodeURIComponent(qParam));
      try {
        const upstreamRes = await fetch(target, { method: linkedApi.method || 'GET' });
        const text = await upstreamRes.text();
        try {
          res.status(upstreamRes.status).json(JSON.parse(text));
        } catch {
          res.status(upstreamRes.status).send(text);
        }
        return;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Upstream timeout';
        res.status(502).json({ ok: false, error: msg });
        return;
      }
    }

    res.json({
      ok: true,
      keyLabel: foundKey.label,
      category: typeParam || foundKey.category,
      query: qParam,
      quota: {
        usedToday: foundKey.usedToday,
        limitPerDay: foundKey.rateLimitPerDay || 'unlimited',
      },
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/telegram/verify-bot', async (req, res) => {
    const { botToken, vaultChatId } = req.body as {
      botToken?: string;
      vaultChatId?: string;
    };
    const token = (botToken || '').trim();
    if (!token || !token.includes(':')) {
      res.status(400).json({ ok: false, error: 'Valid Telegram Bot Token is required.' });
      return;
    }

    try {
      const meRes = await fetch(`https://api.telegram.org/bot${token}/getMe`);
      const meData = (await meRes.json()) as {
        ok?: boolean;
        description?: string;
        result?: { username?: string; first_name?: string };
      };

      if (!meData.ok || !meData.result) {
        res.status(400).json({
          ok: false,
          error: meData.description || 'Invalid Telegram Bot Token',
        });
        return;
      }

      let vaultInfo: { title?: string; type?: string } | null = null;
      let vaultError: string | null = null;
      const cleanVault = (vaultChatId || '').trim();
      if (cleanVault && cleanVault !== '-100') {
        const chatRes = await fetch(
          `https://api.telegram.org/bot${token}/getChat?chat_id=${encodeURIComponent(cleanVault)}`
        );
        const chatData = (await chatRes.json()) as {
          ok?: boolean;
          description?: string;
          result?: { title?: string; type?: string };
        };
        if (chatData.ok && chatData.result) {
          vaultInfo = chatData.result;
        } else {
          vaultError = chatData.description || 'Could not access Vault Channel (make sure bot is admin)';
        }
      }

      res.json({
        ok: true,
        botUsername: meData.result.username || '',
        botName: meData.result.first_name || '',
        vaultInfo,
        vaultError,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Telegram API unreachable',
      });
    }
  });

  app.post('/api/telegram/auto-deliver', async (req, res) => {
    const {
      orderId,
      productTitle,
      botToken,
      botUsername,
      vaultChatId,
      messageIds,
      buyerTarget,
      credentialText,
    } = req.body as {
      orderId?: string;
      productTitle?: string;
      botToken?: string;
      botUsername?: string;
      vaultChatId?: string;
      messageIds?: string;
      buyerTarget?: string;
      credentialText?: string;
    };

    const cleanOrder = (orderId || `ORD-${Date.now()}`).trim();
    const cleanToken = (botToken || '').trim();
    const cleanBuyer = (buyerTarget || '').trim();
    const cleanVault = (vaultChatId || '').trim();
    const parsedIds = (messageIds || '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d+$/.test(s));

    const cleanBotUser = (botUsername || '').replace(/^@/, '').trim();
    const claimDeepLink = cleanBotUser
      ? `https://t.me/${cleanBotUser}?start=${encodeURIComponent(cleanOrder)}`
      : '';

    const store = readStore();
    const pendingList = Array.isArray(store.pendingDeliveries) ? store.pendingDeliveries : [];
    const queueEntry: PendingTelegramDelivery = {
      orderId: cleanOrder,
      productTitle: productTitle || 'Digital Order',
      buyerTarget: cleanBuyer,
      vaultChatId: cleanVault,
      messageIds: parsedIds,
      credentialText: credentialText || '',
      status: 'pending',
      createdAt: Date.now(),
    };

    const saveQueue = (status: 'pending' | 'sent') => {
      queueEntry.status = status;
      const filtered = pendingList.filter((d) => d.orderId !== cleanOrder);
      store.pendingDeliveries = [queueEntry, ...filtered].slice(0, 100);
      writeStore(store);
    };

    if (!cleanToken || !cleanToken.includes(':')) {
      saveQueue('pending');
      res.json({
        ok: true,
        delivered: false,
        queuedForUserbot: true,
        claimDeepLink,
        message: 'Queued for Saved Messages userbot pickup (no Bot Token provided).',
      });
      return;
    }

    const isNumericChat = /^-?\d+$/.test(cleanBuyer);
    if (!isNumericChat) {
      saveQueue('pending');
      res.json({
        ok: true,
        delivered: false,
        needsStart: true,
        claimDeepLink,
        message: 'Telegram Bot requires numeric Chat ID or user clicking Claim in Bot (/start).',
      });
      return;
    }

    let copiedCount = 0;
    let lastError = '';

    try {
      const receiptMsg = [
        `BlackXera.Store · Order Confirmed`,
        `Order ID: ${cleanOrder}`,
        `Item: ${productTitle || 'Digital Package'}`,
        credentialText ? `\nDetails:\n${credentialText}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const sendRes = await fetch(`https://api.telegram.org/bot${cleanToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: cleanBuyer,
          text: receiptMsg,
        }),
      });
      const sendData = (await sendRes.json()) as { ok?: boolean; description?: string };
      if (!sendData.ok) {
        lastError = sendData.description || 'User has not started the bot yet';
        saveQueue('pending');
        res.json({
          ok: true,
          delivered: false,
          needsStart: true,
          claimDeepLink,
          telegramError: lastError,
        });
        return;
      }

      if (cleanVault && cleanVault !== '-100' && parsedIds.length > 0) {
        for (const msgId of parsedIds) {
          const copyRes = await fetch(`https://api.telegram.org/bot${cleanToken}/copyMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: cleanBuyer,
              from_chat_id: cleanVault,
              message_id: Number(msgId),
            }),
          });
          const copyData = (await copyRes.json()) as { ok?: boolean; description?: string };
          if (copyData.ok) {
            copiedCount += 1;
          } else {
            lastError = copyData.description || lastError;
          }
        }
      }

      saveQueue('sent');
      res.json({
        ok: true,
        delivered: true,
        copiedCount,
        claimDeepLink,
        telegramError: lastError || undefined,
      });
    } catch (err) {
      saveQueue('pending');
      res.status(502).json({
        ok: false,
        delivered: false,
        claimDeepLink,
        error: err instanceof Error ? err.message : 'Telegram dispatch error',
      });
    }
  });

  app.get('/api/telegram/pending-orders', (_req, res) => {
    const store = readStore();
    const list = Array.isArray(store.pendingDeliveries) ? store.pendingDeliveries : [];
    res.json({
      ok: true,
      orders: list.filter((o) => o.status === 'pending'),
    });
  });

  app.post('/api/telegram/ack-order', (req, res) => {
    const { orderId } = req.body as { orderId?: string };
    const store = readStore();
    const list = Array.isArray(store.pendingDeliveries) ? store.pendingDeliveries : [];
    store.pendingDeliveries = list.map((o) =>
      o.orderId === orderId ? { ...o, status: 'sent' } : o
    );
    writeStore(store);
    res.json({ ok: true });
  });

  app.post('/api/smm/check', async (req, res) => {
    const { apiUrl, apiKey, action } = req.body as {
      apiUrl?: string;
      apiKey?: string;
      action?: 'balance' | 'services';
    };
    const url = (apiUrl || '').trim();
    const key = (apiKey || '').trim();
    if (!url || !isSafeExternalUrl(url)) {
      res.status(400).json({ ok: false, error: 'Valid public SMM API v2 URL required.' });
      return;
    }
    if (!key) {
      res.status(400).json({ ok: false, error: 'SMM API Key required.' });
      return;
    }

    try {
      const form = new URLSearchParams();
      form.set('key', key);
      form.set('action', action === 'services' ? 'services' : 'balance');
      const upstream = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
      });
      const text = await upstream.text();
      let parsed: unknown = text;
      try {
        parsed = JSON.parse(text);
      } catch {
        // keep text
      }
      res.json({
        ok: upstream.ok,
        status: upstream.status,
        data: Array.isArray(parsed) ? parsed.slice(0, 12) : parsed,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'SMM API unreachable',
      });
    }
  });

  app.post('/api/startup/auth', (req, res) => {
    const { mode, name, gmail, telegramId, password } = req.body as {
      mode?: 'login' | 'register';
      name?: string;
      gmail?: string;
      telegramId?: string;
      password?: string;
    };

    const cleanGmail = (gmail || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();
    const cleanName = (name || '').trim();
    const cleanTg = (telegramId || '').trim();

    if (!cleanGmail || !/^[a-z0-9._%+-]+@gmail\.com$/.test(cleanGmail)) {
      res.status(400).json({
        ok: false,
        error: 'Valid @gmail.com address required (e.g. yourname@gmail.com).',
      });
      return;
    }
    if (cleanPass.length < 4) {
      res.status(400).json({ ok: false, error: 'Password must be at least 4 characters.' });
      return;
    }

    const hash = crypto.createHash('sha256').update(cleanPass).digest('hex');
    const nowLabel = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const store = readStore();
    const users = Array.isArray(store.startupUsers) ? store.startupUsers : [];
    const existing = users.find((u) => u.gmail === cleanGmail);

    if (mode === 'register') {
      if (existing) {
        res.status(409).json({
          ok: false,
          error: 'Yeh Gmail pehle se registered hai. Sign In par switch karein.',
        });
        return;
      }
      const created: StartupAccountRecord = {
        id: `usr-${Date.now()}`,
        name: cleanName || cleanGmail.split('@')[0],
        gmail: cleanGmail,
        telegramId: cleanTg,
        passwordHash: hash,
        joinedAt: nowLabel,
        lastLoginAt: nowLabel,
        createdTimestamp: Date.now(),
      };
      store.startupUsers = [created, ...users];
      writeStore(store);
      res.json({
        ok: true,
        user: {
          id: created.id,
          name: created.name,
          gmail: created.gmail,
          telegramId: created.telegramId,
          joinedAt: created.joinedAt,
          lastLoginAt: created.lastLoginAt,
        },
      });
      return;
    }

    if (!existing) {
      res.status(404).json({
        ok: false,
        error: 'Is Gmail se koi account nahi mila. Pehle Create Account karein.',
      });
      return;
    }

    if (existing.passwordHash !== hash) {
      res.status(401).json({ ok: false, error: 'Galat password hai.' });
      return;
    }

    existing.lastLoginAt = nowLabel;
    if (cleanTg) existing.telegramId = cleanTg;
    store.startupUsers = users.map((u) => (u.id === existing.id ? existing : u));
    writeStore(store);

    const allOrders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
    const userOrders = allOrders.filter((o) => o.buyerGmail === cleanGmail);

    res.json({
      ok: true,
      user: {
        id: existing.id,
        name: existing.name,
        gmail: existing.gmail,
        telegramId: existing.telegramId,
        joinedAt: existing.joinedAt,
        lastLoginAt: existing.lastLoginAt,
      },
      orders: userOrders,
    });
  });

  app.post('/api/startup/orders', (req, res) => {
    const body = req.body as Partial<StartupPurchaseRecord>;
    const cleanGmail = (body.buyerGmail || '').trim().toLowerCase();
    const cleanUtr = (body.utr || '').trim();
    if (!cleanGmail || !cleanUtr) {
      res.status(400).json({ ok: false, error: 'Buyer Gmail and UTR are required.' });
      return;
    }

    const nowLabel = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const record: StartupPurchaseRecord = {
      orderId: body.orderId || `ST-${Math.floor(10000 + Math.random() * 89999)}`,
      buyerName: (body.buyerName || cleanGmail.split('@')[0]).trim(),
      buyerGmail: cleanGmail,
      buyerTelegram: (body.buyerTelegram || '').trim(),
      appFocus: (body.appFocus || 'Complete 8-App Kit').trim(),
      utr: cleanUtr,
      amountInr: Number(body.amountInr) || 200,
      status: 'verified',
      deliveredDirect: Boolean(body.deliveredDirect),
      claimDeepLink: body.claimDeepLink,
      createdAt: body.createdAt || nowLabel,
      timestamp: Date.now(),
    };

    const store = readStore();
    const list = Array.isArray(store.startupOrders) ? store.startupOrders : [];
    store.startupOrders = [record, ...list.filter((o) => o.orderId !== record.orderId)];
    writeStore(store);
    res.json({ ok: true, order: record });
  });

  app.post('/api/startup/admin/ledger', (req, res) => {
    const { password } = req.body as { password?: string };
    const store = readStore();
    const expected = store.settings.masterPassword || 'admin123';
    if (typeof password !== 'string' || password.trim() !== expected) {
      res.status(401).json({ ok: false, error: 'Invalid admin password' });
      return;
    }

    const users = (Array.isArray(store.startupUsers) ? store.startupUsers : []).map((u) => ({
      id: u.id,
      name: u.name,
      gmail: u.gmail,
      telegramId: u.telegramId,
      joinedAt: u.joinedAt,
      lastLoginAt: u.lastLoginAt,
      createdTimestamp: u.createdTimestamp,
    }));
    const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];

    res.json({
      ok: true,
      users,
      orders,
    });
  });

  app.post('/api/startup/admin/order-status', (req, res) => {
    const { password, orderId, status } = req.body as {
      password?: string;
      orderId?: string;
      status?: 'verified' | 'pending' | 'revoked';
    };
    const store = readStore();
    const expected = store.settings.masterPassword || 'admin123';
    if (typeof password !== 'string' || password.trim() !== expected) {
      res.status(401).json({ ok: false, error: 'Invalid admin password' });
      return;
    }
    if (!orderId || (status !== 'verified' && status !== 'pending' && status !== 'revoked')) {
      res.status(400).json({ ok: false, error: 'Invalid orderId or status' });
      return;
    }

    const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
    store.startupOrders = orders.map((o) =>
      o.orderId === orderId ? { ...o, status } : o
    );
    writeStore(store);
    res.json({ ok: true, orders: store.startupOrders });
  });
}
