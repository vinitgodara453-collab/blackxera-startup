import express, { Express } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ImapFlow } from 'imapflow';
import QRCode from 'qrcode';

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
  walletBalanceInr?: number;
  joinedAt: string;
  lastLoginAt: string;
  createdTimestamp: number;
}

export interface WalletRechargeRecord {
  rechargeId: string;
  buyerName: string;
  buyerGmail?: string;
  buyerTelegram: string;
  buyerChatId?: string;
  amountInr: number;
  utr: string;
  status: 'verified' | 'pending' | 'revoked';
  verifiedBy?: 'imap' | 'webhook' | 'admin' | 'none';
  verificationNote?: string;
  note?: string;
  createdAt: string;
  timestamp: number;
}

export interface PaymentAlertRecord {
  id: string;
  utr: string;
  amountInr: number;
  senderText: string;
  source: 'webhook' | 'imap';
  receivedAt: number;
}

export interface TelegramSubscriberRecord {
  chatId: string;
  username: string;
  firstName: string;
  updatedAt: number;
}

export interface TelegramVaultItemRecord {
  chatId: string;
  messageId: number;
  label?: string;
  addedAt: number;
}

export interface KnownChannelRecord {
  chatId: string;
  title: string;
  username?: string;
  status: string;
  updatedAt: number;
}

export interface StartupPurchaseRecord {
  orderId: string;
  buyerName: string;
  buyerGmail?: string;
  buyerTelegram: string;
  buyerChatId?: string;
  itemId?: string;
  itemCategory?: string;
  appFocus: string;
  utr: string;
  amountInr: number;
  status: 'verified' | 'pending' | 'revoked';
  verifiedBy?: 'imap' | 'webhook' | 'admin' | 'none';
  verificationNote?: string;
  deliveredDirect: boolean;
  claimDeepLink?: string;
  createdAt: string;
  timestamp: number;
}

export interface HubStore {
  keys: KeyRecord[];
  customApis: CustomApiRecord[];
  pendingDeliveries?: PendingTelegramDelivery[];
  telegramSubscribers?: TelegramSubscriberRecord[];
  telegramVaultItems?: TelegramVaultItemRecord[];
  knownChannels?: KnownChannelRecord[];
  startupUsers?: StartupAccountRecord[];
  startupOrders?: StartupPurchaseRecord[];
  walletRecharges?: WalletRechargeRecord[];
  botWallets?: Record<string, number>;
  paymentAlerts?: PaymentAlertRecord[];
  pendingBotSelections?: Record<string, { itemId: string; title: string; amountInr: number }>;
  pendingBotRecharges?: Record<string, { amountInr: number; createdAt: number }>;
  settings: {
    brandName: string;
    ownerHandle: string;
    telegramUrl: string;
    masterPassword: string;
    maintenanceMode: boolean;
    publicLookupEnabled: boolean;
    imapEmail?: string;
    imapAppPassword?: string;
    webhookSecret?: string;
    telegramBotToken?: string;
    telegramBotUsername?: string;
    telegramVaultChatId?: string;
    telegramDefaultMsgIds?: string;
    telegramBotWebhookUrl?: string;
    ownerChatId?: string;
    broadcastChannels?: string;
    customDeliveryPayload?: string;
    upiId?: string;
    startupPriceInr?: number;
    itemPrices?: Record<string, number>;
  };
}

const DEFAULT_STORE: HubStore = {
  keys: [],
  customApis: [],
  pendingDeliveries: [],
  telegramSubscribers: [],
  telegramVaultItems: [],
  knownChannels: [],
  startupUsers: [],
  startupOrders: [],
  walletRecharges: [],
  botWallets: {},
  paymentAlerts: [],
  pendingBotSelections: {},
  pendingBotRecharges: {},
  settings: {
    brandName: 'BlackXera Startup',
    ownerHandle: '@DEVELOPERxEra',
    telegramUrl: 'https://t.me/DEVELOPERxEra',
    masterPassword: process.env.ADMIN_PASSWORD || 'admin123',
    maintenanceMode: false,
    publicLookupEnabled: true,
    imapEmail: process.env.IMAP_EMAIL || '',
    imapAppPassword: process.env.IMAP_APP_PASSWORD || '',
    webhookSecret: process.env.PAYMENT_WEBHOOK_SECRET || 'bx-pay-2026',
    telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || '',
    telegramBotUsername: process.env.TELEGRAM_BOT_USERNAME || 'BlackXeraDeliveryBot',
    telegramVaultChatId: process.env.TELEGRAM_VAULT_CHAT_ID || '-100',
    telegramDefaultMsgIds: process.env.TELEGRAM_DEFAULT_MSG_IDS || '2,3,4',
    telegramBotWebhookUrl: '',
    ownerChatId: process.env.OWNER_CHAT_ID || '',
    broadcastChannels: process.env.TELEGRAM_BROADCAST_CHANNELS || '',
    customDeliveryPayload: '',
    upiId: process.env.OWNER_UPI_ID || 'sihagchoudhary1@fam',
    startupPriceInr: Number(process.env.STARTUP_PRICE_INR || 799),
    itemPrices: {},
  },
};

function readStore(): HubStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as HubStore;
      return {
        ...structuredClone(DEFAULT_STORE),
        ...parsed,
        settings: {
          ...structuredClone(DEFAULT_STORE.settings),
          ...(parsed.settings || {}),
        },
        knownChannels: Array.isArray(parsed.knownChannels) ? parsed.knownChannels : [],
        walletRecharges: Array.isArray(parsed.walletRecharges) ? parsed.walletRecharges : [],
        botWallets: parsed.botWallets && typeof parsed.botWallets === 'object' ? parsed.botWallets : {},
      };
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

async function verifyPaymentViaImap(
  imapEmail: string,
  imapAppPassword: string,
  utr: string,
  expectedAmount: number
): Promise<{ matched: boolean; snippet?: string }> {
  if (!imapEmail || !imapAppPassword || !utr) {
    return { matched: false };
  }

  const client = new ImapFlow({
    host: 'imap.gmail.com',
    port: 993,
    secure: true,
    auth: {
      user: imapEmail.trim(),
      pass: imapAppPassword.replace(/\s+/g, ''),
    },
    logger: false,
    connectionTimeout: 7000,
    greetingTimeout: 7000,
  });

  try {
    await client.connect();
    const lock = await client.getMailboxLock('INBOX');
    try {
      const sinceDate = new Date(Date.now() - 48 * 60 * 60 * 1000);
      const uids = await client.search({ since: sinceDate }, { uid: true });
      const recentUids = Array.isArray(uids) ? uids.slice(-35).reverse() : [];
      const amtStr = String(Math.round(expectedAmount));
      const amtRegex = new RegExp(`(?:rs\\.?|inr|₹|\\b)${amtStr}(?:\\.00)?\\b`, 'i');
      const creditHints = /(received|credited|credit|payment|upi|fampay|bhim|gpay|phonepe|paytm)/i;

      for (const uid of recentUids) {
        const msg = await client.fetchOne(String(uid), { source: true }, { uid: true });
        if (!msg || !('source' in msg) || !msg.source) continue;
        const rawText = msg.source.toString('utf-8');
        if (
          rawText.includes(utr) &&
          amtRegex.test(rawText) &&
          creditHints.test(rawText)
        ) {
          return {
            matched: true,
            snippet: `Gmail alert matched UTR ${utr} for ₹${amtStr}`,
          };
        }
      }
      return { matched: false };
    } finally {
      lock.release();
    }
  } catch {
    return { matched: false };
  } finally {
    await client.logout().catch(() => undefined);
  }
}

const OWNER_ADMIN_EMAILS = new Set(
  [
    'vinitgodara453@gmail.com',
    'bajranggodara930@gmail.com',
    ...(process.env.OWNER_ADMIN_EMAILS || '').split(','),
  ]
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

function isOwnerAdminEmail(gmail?: string): boolean {
  if (!gmail) return false;
  return OWNER_ADMIN_EMAILS.has(gmail.trim().toLowerCase());
}

function buildTelegramFullKitText(store: HubStore, order: StartupPurchaseRecord): string {
  const header = [
    `${store.settings.brandName} · VERIFIED STARTUP PACK (${order.orderId})`,
    `Buyer: ${order.buyerName} (${order.buyerGmail})`,
    `Telegram: ${order.buyerTelegram} | Paid: ₹${order.amountInr} | UTR: ${order.utr}`,
    ``,
  ].join('\n');

  const customText = (store.settings.customDeliveryPayload || '').trim();
  if (customText) {
    return `${header}${customText}\n\nOfficial Owner Support: ${store.settings.ownerHandle || '@DEVELOPERxEra'}`;
  }

  return (
    header +
    [
      `1) BEST & SASTE REAL PANELS (DIRECT LINKS + RATES):`,
      `- Wholesale SMM Panel (Members/Followers ₹22–₹45 per 1K):`,
      `  Link 1: https://justanotherpanel.com (Global Wholesale API v2)`,
      `  Link 2: https://peakerr.com (Cheapest Non-Drop Refill Services)`,
      `  Basic Use: Register -> ₹50–₹100 test deposit -> Pick "30D/60D Non-Drop Refill" ID -> Public link + Drip-Feed ON -> Sell at ₹80–₹150/1K.`,
      ``,
      `- All-App OTP Verification Panel (WA/TG/Gmail/IG ₹8–₹35 per OTP):`,
      `  Link 1: https://5sim.net (Multi-country OTP + Instant Auto-Refund if no SMS)`,
      `  Link 2: https://sms-activate.io (API stubs handler_api.php)`,
      `  Basic Use: Select India (+91) / Indo (+62) -> Pick App -> Paste Number -> Copy OTP -> Immediately turn ON 2-Step PIN.`,
      ``,
      `- Telegram Account Panels (Lolzteam / LZT Style Cheap TData & Session+JSON Markets):`,
      `  1) LZT Market (Lolzteam P2P Escrow): https://lzt.market (Saste bulk accounts + escrow; low $1-$5 crypto top-up)`,
      `  2) HStock Automated Market: https://hstock.org (Low ~$2-$5 deposit, instant TData/Session + SpamCheck)`,
      `  3) DarkStore Shop: https://darkstore.store (Cheap $0.25-$0.60 fresh autoregs, small crypto minimum deposit)`,
      `  4) DragonSIM Bulk Store: https://dragonsim.net (TData + Session+JSON bundled, auto bulk discount)`,
      `  5) AccsMarket Global: https://accsmarket.com (Aged accounts & mixed GEOs, ~$5 min balance)`,
      `  Safety Tools: https://t.me/SpamBot (Must say "Good news, no limits") | https://my.telegram.org | https://t.me/BotFather`,
      `  Basic Use: Har panel me pehle $1-$5 (₹100-₹450) crypto test deposit karein -> "No Spamblock" filter lagayein -> TData/Session lete hi Settings > Devices clean karke 2FA lagayein.`,
      ``,
      `2) FAKE PANEL SE BACHNE KE 3 GOLDEN RULES:`,
      `- Kabhi bhi bina live dashboard/escrow wale unknown Telegram DM seller ko advance mat dein.`,
      `- Har naye panel me pehle sirf ₹50–₹200 test deposit karke 1 account / 100 members check karein.`,
      `- "No Refill" ₹10 wale bot members avoid karein; hamesha "Non-Drop + Refill" select karein.`,
      ``,
      `3) HAR APP KA SELLING BASIC GUIDE:`,
      `- Telegram: Aged IDs se max 15–20 invites/day (60s gap) + Force-Join Bot + Panel Drip-Feed.`,
      `- Instagram: 7–12s hook Reels + Story DM keyword + HQ Refill Followers (Account Public rakhein).`,
      `- WhatsApp: Dual-App + Fresh Country OTP + 2FA PIN + 48h warm-up before Status Catalog.`,
      `- YouTube / FB / X / Discord / Gmail: Aged Gmail + 16-digit App Password for FamPay/Bank alerts.`,
      ``,
      `4) BLACKX ERA — 6 READY PYTHON BOT FILES (NECHE BHEJE GAYE HAIN):`,
      `- blackxera_tg_account_selling_bot.py (TG TData/Session Selling Bot)`,
      `- blackxera_whatsapp_otp_selling_bot.py (WhatsApp & App OTP Bot)`,
      `- blackxera_voting_contest_bot.py (Force-Join Channel Voting Bot)`,
      `- blackxera_smm_reseller_bot.py (SMM API v2 Reseller Bot)`,
      `- blackxera_vip_channel_access_bot.py (Single-Use Paid Channel Bot)`,
      `- blackxera_saved_messages_deliverer_bot.py (Saved Messages Auto-Forwarder)`,
      ``,
      `Official Owner Support: ${store.settings.ownerHandle || '@DEVELOPERxEra'}`,
    ].join('\n')
  );
}

async function sendTelegramLongText(
  token: string,
  chatId: string,
  fullText: string
): Promise<boolean> {
  if (!token || !chatId || !fullText) return false;
  const maxChunk = 3800;
  const lines = fullText.split('\n');
  const chunks: string[] = [];
  let buf = '';

  for (const line of lines) {
    if (buf.length + line.length + 1 > maxChunk) {
      if (buf) chunks.push(buf);
      if (line.length > maxChunk) {
        for (let i = 0; i < line.length; i += maxChunk) {
          chunks.push(line.slice(i, i + maxChunk));
        }
        buf = '';
      } else {
        buf = line;
      }
    } else {
      buf = buf ? `${buf}\n${line}` : line;
    }
  }
  if (buf) chunks.push(buf);

  let anySent = false;
  for (const chunk of chunks) {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: chunk }),
    }).catch(() => null);
    if (res) {
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
      if (data.ok) {
        anySent = true;
      } else if (!anySent) {
        return false;
      }
    }
  }
  return anySent;
}

const BLACKXERA_DELIVERABLE_PY_SCRIPTS: {
  filename: string;
  title: string;
  shortLabel: string;
  requirements: string;
  summary: string;
  caption: string;
  code: string;
}[] = [
  {
    filename: 'blackxera_tg_account_selling_bot.py',
    title: 'BlackX Era — TG Account Selling Bot',
    shortLabel: '1. TG Account Selling Bot',
    requirements: 'pip install pyTelegramBotAPI',
    summary: 'TData / .session ZIP folder auto-stock reader + UPI UTR submit + Owner Approve -> instant ZIP delivery.',
    caption: '1/6 · BlackX Era — TG Account Selling Bot (pip install pyTelegramBotAPI)',
    code: [
      '# BlackX Era — TG Account Selling Bot (TData / Session + JSON)',
      '# File: blackxera_tg_account_selling_bot.py',
      '# Install: pip install pyTelegramBotAPI',
      '# Stock folder: ./tg_stock/*.zip (Har file 1 account ka ZIP rakhein)',
      '',
      'import os, glob, shutil, sqlite3',
      'import telebot',
      'from telebot import types',
      '',
      'BOT_TOKEN = "YOUR_BOT_TOKEN"',
      'OWNER_ID = 123456789  # Apna Telegram Numeric ID (/myid se dekhein)',
      'UPI_ID = "sihagchoudhary1@fam"',
      'PRICE_INR = 120',
      'STOCK_DIR = "tg_stock"',
      'SOLD_DIR = "tg_sold"',
      '',
      'os.makedirs(STOCK_DIR, exist_ok=True)',
      'os.makedirs(SOLD_DIR, exist_ok=True)',
      '',
      'bot = telebot.TeleBot(BOT_TOKEN)',
      'db = sqlite3.connect("blackxera_tg_shop.db", check_same_thread=False)',
      'db.execute("CREATE TABLE IF NOT EXISTS orders (order_id TEXT PRIMARY KEY, user_id INT, utr TEXT UNIQUE, status TEXT)")',
      'db.commit()',
      '',
      'def get_stock_files():',
      '    return sorted(glob.glob(os.path.join(STOCK_DIR, "*.zip")))',
      '',
      '@bot.message_handler(commands=["start"])',
      'def start_cmd(msg):',
      '    stock = len(get_stock_files())',
      '    kb = types.InlineKeyboardMarkup()',
      '    kb.add(types.InlineKeyboardButton(f"Buy 1 Aged TG Account (₹{PRICE_INR}) · Stock: {stock}", callback_data="buy_tg"))',
      '    bot.send_message(',
      '        msg.chat.id,',
      '        f"🔥 *BlackX Era — Aged Telegram Accounts*\\n\\n✅ Fresh & Aged TData / Session+JSON\\n✅ 2FA Password Included\\n📦 Available Stock: *{stock}*\\n💰 Price: *₹{PRICE_INR}*",',
      '        parse_mode="Markdown",',
      '        reply_markup=kb,',
      '    )',
      '',
      '@bot.message_handler(commands=["addstock"])',
      'def add_stock_info(msg):',
      '    if msg.from_user.id == OWNER_ID:',
      '        bot.reply_to(msg, "Koi bhi .zip account file mujhe forward karein, main automatically tg_stock/ me save kar dunga!")',
      '',
      '@bot.message_handler(content_types=["document"])',
      'def save_owner_zip(msg):',
      '    if msg.from_user.id != OWNER_ID:',
      '        return',
      '    file_name = msg.document.file_name or f"tg_{msg.message_id}.zip"',
      '    if not file_name.lower().endswith(".zip"):',
      '        return',
      '    file_info = bot.get_file(msg.document.file_id)',
      '    downloaded = bot.download_file(file_info.file_path)',
      '    save_path = os.path.join(STOCK_DIR, file_name)',
      '    with open(save_path, "wb") as f:',
      '        f.write(downloaded)',
      '    bot.reply_to(msg, f"✅ Added `{file_name}` to stock! Total stock: {len(get_stock_files())}", parse_mode="Markdown")',
      '',
      '@bot.callback_query_handler(func=lambda c: c.data == "buy_tg")',
      'def ask_payment(call):',
      '    if not get_stock_files():',
      '        bot.answer_callback_query(call.id, "Abhi stock out hai, thodi der baad try karein.", show_alert=True)',
      '        return',
      '    bot.send_message(',
      '        call.message.chat.id,',
      '        f"💳 Pay *₹{PRICE_INR}* to UPI: `{UPI_ID}`\\n\\nPay karne ke baad apna *12-digit UTR* yahan reply me bhejein (Example: `432198765432`).",',
      '        parse_mode="Markdown",',
      '    )',
      '',
      '@bot.message_handler(func=lambda m: m.text and m.text.strip().isdigit() and len(m.text.strip()) == 12)',
      'def submit_utr(msg):',
      '    utr = msg.text.strip()',
      '    try:',
      '        order_id = f"BXTG-{msg.message_id}"',
      '        db.execute("INSERT INTO orders VALUES (?, ?, ?, \'pending\')", (order_id, msg.from_user.id, utr))',
      '        db.commit()',
      '    except sqlite3.IntegrityError:',
      '        bot.reply_to(msg, "❌ Yeh UTR pehle hi use ho chuka hai.")',
      '        return',
      '    kb = types.InlineKeyboardMarkup()',
      '    kb.add(',
      '        types.InlineKeyboardButton("✅ Approve & Send Account", callback_data=f"app:{order_id}"),',
      '        types.InlineKeyboardButton("❌ Reject", callback_data=f"rej:{order_id}"),',
      '    )',
      '    bot.send_message(OWNER_ID, f"🔔 *BlackX Era New TG Order*\\nOrder: `{order_id}`\\nBuyer: @{msg.from_user.username or msg.from_user.id}\\nUTR: `{utr}`\\nAmount: ₹{PRICE_INR}", parse_mode="Markdown", reply_markup=kb)',
      '    bot.reply_to(msg, "✅ UTR submit ho gaya hai! Owner approve karte hi account ZIP yahin mil jayega.")',
      '',
      '@bot.callback_query_handler(func=lambda c: c.data.startswith(("app:", "rej:")))',
      'def handle_owner_decision(call):',
      '    if call.from_user.id != OWNER_ID:',
      '        bot.answer_callback_query(call.id, "Sirf Owner hi approve kar sakta hai.", show_alert=True)',
      '        return',
      '    action, order_id = call.data.split(":", 1)',
      '    row = db.execute("SELECT user_id, utr, status FROM orders WHERE order_id=?", (order_id,)).fetchone()',
      '    if not row:',
      '        return',
      '    buyer_id, utr, _status = row',
      '    if action == "rej":',
      '        db.execute("UPDATE orders SET status=\'rejected\' WHERE order_id=?", (order_id,))',
      '        db.commit()',
      '        bot.send_message(buyer_id, f"❌ Order {order_id} (UTR {utr}) reject ho gaya kyunki payment receive nahi hui.")',
      '        bot.edit_message_text(f"❌ Rejected {order_id}", call.message.chat.id, call.message.message_id)',
      '        return',
      '    files = get_stock_files()',
      '    if not files:',
      '        bot.answer_callback_query(call.id, "Stock empty! Pehle 1 .zip file bot ko bhejein.", show_alert=True)',
      '        return',
      '    acc_file = files[0]',
      '    with open(acc_file, "rb") as doc:',
      '        bot.send_document(buyer_id, doc, caption=f"✅ Payment Verified ({order_id})!\\nRule: Login ke baad 2FA password turant change karein.")',
      '    shutil.move(acc_file, os.path.join(SOLD_DIR, os.path.basename(acc_file)))',
      '    db.execute("UPDATE orders SET status=\'verified\' WHERE order_id=?", (order_id,))',
      '    db.commit()',
      '    bot.edit_message_text(f"✅ Approved & Sent {os.path.basename(acc_file)} to {buyer_id}", call.message.chat.id, call.message.message_id)',
      '',
      'print("BlackX Era — TG Account Selling Bot Running...")',
      'bot.infinity_polling()',
    ].join('\n'),
  },
  {
    filename: 'blackxera_whatsapp_otp_selling_bot.py',
    title: 'BlackX Era — WhatsApp OTP Selling Bot',
    shortLabel: '2. WhatsApp OTP Selling Bot',
    requirements: 'pip install pyTelegramBotAPI requests',
    summary: '5SIM / SMS-Activate API se WhatsApp, TG, IG, Gmail OTP numbers allocate + auto-poll + auto-refund bot.',
    caption: '2/6 · BlackX Era — WhatsApp OTP Selling Bot (pip install pyTelegramBotAPI requests)',
    code: [
      '# BlackX Era — WhatsApp & All-App OTP Selling Bot',
      '# File: blackxera_whatsapp_otp_selling_bot.py',
      '# Install: pip install pyTelegramBotAPI requests',
      '',
      'import time, threading, requests, sqlite3',
      'import telebot',
      'from telebot import types',
      '',
      'BOT_TOKEN = "YOUR_BOT_TOKEN"',
      'OWNER_ID = 123456789',
      'OTP_API_KEY = "YOUR_SMS_ACTIVATE_OR_5SIM_API_KEY"',
      'OTP_API_BASE = "https://api.sms-activate.io/stubs/handler_api.php"',
      '',
      'SERVICES = {',
      '    "wa": ("WhatsApp India (+91)", 22, 45),',
      '    "tg": ("Telegram Number", 22, 55),',
      '    "ig": ("Instagram Verify", 22, 25),',
      '    "go": ("Google / Gmail OTP", 22, 30),',
      '}',
      '',
      'bot = telebot.TeleBot(BOT_TOKEN)',
      'db = sqlite3.connect("blackxera_otp_wallets.db", check_same_thread=False)',
      'db.execute("CREATE TABLE IF NOT EXISTS wallets (user_id INT PRIMARY KEY, balance INT DEFAULT 0)")',
      'db.commit()',
      '',
      'def get_bal(uid):',
      '    row = db.execute("SELECT balance FROM wallets WHERE user_id=?", (uid,)).fetchone()',
      '    if not row:',
      '        db.execute("INSERT INTO wallets (user_id, balance) VALUES (?, 0)", (uid,))',
      '        db.commit()',
      '        return 0',
      '    return row[0]',
      '',
      'def add_bal(uid, amount):',
      '    cur = get_bal(uid)',
      '    db.execute("UPDATE wallets SET balance=? WHERE user_id=?", (cur + amount, uid))',
      '    db.commit()',
      '',
      '@bot.message_handler(commands=["start"])',
      'def start_otp(msg):',
      '    bal = get_bal(msg.from_user.id)',
      '    kb = types.InlineKeyboardMarkup()',
      '    for code, (label, _country, price) in SERVICES.items():',
      '        kb.add(types.InlineKeyboardButton(f"{label} — ₹{price}", callback_data=f"getnum:{code}"))',
      '    bot.send_message(msg.chat.id, f"📲 *BlackX Era — WhatsApp & All-App OTP Store*\\n💰 Balance: *₹{bal}*\\n\\nSelect service below (Owner: `/addbal USER_ID AMOUNT`):", parse_mode="Markdown", reply_markup=kb)',
      '',
      '@bot.message_handler(commands=["addbal"])',
      'def owner_add_bal(msg):',
      '    if msg.from_user.id != OWNER_ID:',
      '        return',
      '    parts = msg.text.split()',
      '    if len(parts) != 3:',
      '        bot.reply_to(msg, "Usage: /addbal 612345678 100")',
      '        return',
      '    uid, amt = int(parts[1]), int(parts[2])',
      '    add_bal(uid, amt)',
      '    bot.reply_to(msg, f"✅ Added ₹{amt} to {uid}. New Balance: ₹{get_bal(uid)}")',
      '    bot.send_message(uid, f"💰 Owner ne aapke wallet me ₹{amt} add kar diye hain!")',
      '',
      '@bot.callback_query_handler(func=lambda c: c.data.startswith("getnum:"))',
      'def buy_number(call):',
      '    svc = call.data.split(":", 1)[1]',
      '    label, country, price = SERVICES[svc]',
      '    uid = call.from_user.id',
      '    if get_bal(uid) < price:',
      '        bot.answer_callback_query(call.id, f"Low balance! Needed ₹{price}.", show_alert=True)',
      '        return',
      '    r = requests.get(OTP_API_BASE, params={"api_key": OTP_API_KEY, "action": "getNumber", "service": svc, "country": country}, timeout=12).text',
      '    if not r.startswith("ACCESS_NUMBER:"):',
      '        bot.answer_callback_query(call.id, f"Stock busy ({r}). Try again!", show_alert=True)',
      '        return',
      '    _, act_id, phone = r.split(":")',
      '    add_bal(uid, -price)',
      '    sent = bot.send_message(call.message.chat.id, f"✅ *{label} Allocated*\\n📞 Number: `+{phone}`\\n🆔 ID: `{act_id}`\\n⏳ OTP wait ho raha hai...", parse_mode="Markdown")',
      '    def poll_loop():',
      '        for _ in range(36):',
      '            time.sleep(5)',
      '            st = requests.get(OTP_API_BASE, params={"api_key": OTP_API_KEY, "action": "getStatus", "id": act_id}, timeout=10).text',
      '            if st.startswith("STATUS_OK:"):',
      '                otp = st.split(":", 1)[1]',
      '                bot.edit_message_text(f"🎉 *OTP Received!*\\n📞 `+{phone}`\\n🔐 Code: `{otp}`", call.message.chat.id, sent.message_id, parse_mode="Markdown")',
      '                return',
      '        requests.get(OTP_API_BASE, params={"api_key": OTP_API_KEY, "action": "setStatus", "status": 8, "id": act_id}, timeout=10)',
      '        add_bal(uid, price)',
      '        bot.edit_message_text(f"⏰ Timeout: OTP nahi aaya — ₹{price} wallet me refund kar diya gaya.", call.message.chat.id, sent.message_id)',
      '    threading.Thread(target=poll_loop, daemon=True).start()',
      '',
      'print("BlackX Era — WhatsApp OTP Selling Bot Running...")',
      'bot.infinity_polling()',
    ].join('\n'),
  },
  {
    filename: 'blackxera_voting_contest_bot.py',
    title: 'BlackX Era — Voting & Giveaway Bot',
    shortLabel: '3. Voting Contest Bot',
    requirements: 'pip install pyTelegramBotAPI',
    summary: 'Force-join channel check + 1-user-1-vote anti-cheat lock + personal vote link + top-10 leaderboard.',
    caption: '3/6 · BlackX Era — Voting & Giveaway Bot (pip install pyTelegramBotAPI)',
    code: [
      '# BlackX Era — Channel Growth Voting & Contest Bot',
      '# File: blackxera_voting_contest_bot.py',
      '# Install: pip install pyTelegramBotAPI',
      '# Note: Bot ko REQUIRED_CHANNEL me Admin banayein.',
      '',
      'import sqlite3',
      'import telebot',
      'from telebot import types',
      '',
      'BOT_TOKEN = "YOUR_BOT_TOKEN"',
      'OWNER_ID = 123456789',
      'REQUIRED_CHANNEL = "@YOUR_CHANNEL_USERNAME"',
      '',
      'bot = telebot.TeleBot(BOT_TOKEN)',
      'db = sqlite3.connect("blackxera_votes.db", check_same_thread=False)',
      'db.execute("CREATE TABLE IF NOT EXISTS candidates (user_id INT PRIMARY KEY, name TEXT, votes INT DEFAULT 0)")',
      'db.execute("CREATE TABLE IF NOT EXISTS voter_log (voter_id INT PRIMARY KEY, voted_for INT)")',
      'db.commit()',
      '',
      'def is_joined(user_id):',
      '    try:',
      '        m = bot.get_chat_member(REQUIRED_CHANNEL, user_id)',
      '        return m.status in ("member", "administrator", "creator")',
      '    except Exception:',
      '        return False',
      '',
      'def vote_keyboard(cand_id, count):',
      '    kb = types.InlineKeyboardMarkup()',
      '    kb.add(types.InlineKeyboardButton(f"❤️ Vote ({count})", callback_data=f"vote:{cand_id}"))',
      '    return kb',
      '',
      '@bot.message_handler(commands=["start"])',
      'def start_voting(msg):',
      '    arg = msg.text.replace("/start", "").strip()',
      '    if arg.startswith("v_"):',
      '        cand_id = int(arg.replace("v_", ""))',
      '        row = db.execute("SELECT name, votes FROM candidates WHERE user_id=?", (cand_id,)).fetchone()',
      '        if row:',
      '            bot.send_message(msg.chat.id, f"🏆 *BlackX Era Voting Participant:* {row[0]}\\n🔥 Current Votes: *{row[1]}*\\n\\nVote dene ke liye {REQUIRED_CHANNEL} join karein!", parse_mode="Markdown", reply_markup=vote_keyboard(cand_id, row[1]))',
      '            return',
      '    kb = types.InlineKeyboardMarkup()',
      '    kb.add(types.InlineKeyboardButton("🎯 Participate & Get My Vote Link", callback_data="join_contest"))',
      '    kb.add(types.InlineKeyboardButton("📊 Live Top 10 Leaderboard", callback_data="leaderboard"))',
      '    bot.send_message(msg.chat.id, f"🎉 *BlackX Era — Live Voting Contest*\\nJoin {REQUIRED_CHANNEL} aur apna link share karke votes collect karein!", parse_mode="Markdown", reply_markup=kb)',
      '',
      '@bot.callback_query_handler(func=lambda c: c.data == "join_contest")',
      'def register_candidate(call):',
      '    uid = call.from_user.id',
      '    if not is_joined(uid):',
      '        bot.answer_callback_query(call.id, f"Pehle {REQUIRED_CHANNEL} join karein!", show_alert=True)',
      '        return',
      '    name = call.from_user.first_name or f"User {uid}"',
      '    db.execute("INSERT OR IGNORE INTO candidates VALUES (?, ?, 0)", (uid, name))',
      '    db.commit()',
      '    link = f"https://t.me/{bot.get_me().username}?start=v_{uid}"',
      '    bot.send_message(call.message.chat.id, f"✅ *You are registered!*\\nApna personal vote link share karein:\\n`{link}`", parse_mode="Markdown")',
      '',
      '@bot.callback_query_handler(func=lambda c: c.data.startswith("vote:"))',
      'def cast_vote(call):',
      '    voter_id = call.from_user.id',
      '    cand_id = int(call.data.split(":", 1)[1])',
      '    if not is_joined(voter_id):',
      '        bot.answer_callback_query(call.id, f"Vote ke liye {REQUIRED_CHANNEL} join karein!", show_alert=True)',
      '        return',
      '    if db.execute("SELECT voted_for FROM voter_log WHERE voter_id=?", (voter_id,)).fetchone():',
      '        bot.answer_callback_query(call.id, "Aap pehle hi 1 vote de chuke hain!", show_alert=True)',
      '        return',
      '    db.execute("INSERT INTO voter_log VALUES (?, ?)", (voter_id, cand_id))',
      '    db.execute("UPDATE candidates SET votes = votes + 1 WHERE user_id=?", (cand_id,))',
      '    db.commit()',
      '    nv = db.execute("SELECT votes FROM candidates WHERE user_id=?", (cand_id,)).fetchone()[0]',
      '    bot.answer_callback_query(call.id, "✅ Vote Counted!")',
      '    bot.edit_message_reply_markup(call.message.chat.id, call.message.message_id, reply_markup=vote_keyboard(cand_id, nv))',
      '',
      '@bot.callback_query_handler(func=lambda c: c.data == "leaderboard")',
      'def show_top(call):',
      '    rows = db.execute("SELECT name, votes FROM candidates ORDER BY votes DESC LIMIT 10").fetchall()',
      '    board = "\\n".join([f"{i+1}. {r[0]} — {r[1]} votes" for i, r in enumerate(rows)]) or "No participants yet."',
      '    bot.send_message(call.message.chat.id, f"🏆 *Top Contest Leaderboard*\\n\\n{board}", parse_mode="Markdown")',
      '',
      'print("BlackX Era — Voting Contest Bot Running...")',
      'bot.infinity_polling()',
    ].join('\n'),
  },
  {
    filename: 'blackxera_smm_reseller_bot.py',
    title: 'BlackX Era — SMM Reseller Bot',
    shortLabel: '4. SMM Reseller Bot',
    requirements: 'pip install pyTelegramBotAPI requests',
    summary: 'Apne wholesale SMM API v2 ko Telegram bot se jodein — wallet credit, auto-order placement & live /status check.',
    caption: '4/6 · BlackX Era — SMM Reseller Bot (pip install pyTelegramBotAPI requests)',
    code: [
      '# BlackX Era — Automated SMM Reseller Bot (Members / Followers / Views)',
      '# File: blackxera_smm_reseller_bot.py',
      '# Install: pip install pyTelegramBotAPI requests',
      '',
      'import requests, sqlite3',
      'import telebot',
      'from telebot import types',
      '',
      'BOT_TOKEN = "YOUR_BOT_TOKEN"',
      'OWNER_ID = 123456789',
      'SMM_API_URL = "https://justanotherpanel.com/api/v2"',
      'SMM_API_KEY = "YOUR_PANEL_API_KEY"',
      '',
      'CATALOG = {',
      '    "tg_mem": {"title": "TG Non-Drop Members (1K)", "service": 1042, "qty": 1000, "price": 90},',
      '    "ig_fol": {"title": "IG Non-Drop Followers (1K)", "service": 2110, "qty": 1000, "price": 75},',
      '    "yt_view": {"title": "YT Real Views (1K)", "service": 3055, "qty": 1000, "price": 130},',
      '}',
      '',
      'bot = telebot.TeleBot(BOT_TOKEN)',
      'db = sqlite3.connect("blackxera_smm_users.db", check_same_thread=False)',
      'db.execute("CREATE TABLE IF NOT EXISTS users (user_id INT PRIMARY KEY, balance INT DEFAULT 0)")',
      'db.commit()',
      'pending_links = {}',
      '',
      'def get_bal(uid):',
      '    r = db.execute("SELECT balance FROM users WHERE user_id=?", (uid,)).fetchone()',
      '    if not r:',
      '        db.execute("INSERT INTO users VALUES (?, 0)", (uid,))',
      '        db.commit()',
      '        return 0',
      '    return r[0]',
      '',
      'def add_bal(uid, amt):',
      '    db.execute("UPDATE users SET balance=? WHERE user_id=?", (get_bal(uid) + amt, uid))',
      '    db.commit()',
      '',
      '@bot.message_handler(commands=["start"])',
      'def smm_home(msg):',
      '    bal = get_bal(msg.from_user.id)',
      '    kb = types.InlineKeyboardMarkup()',
      '    for k, v in CATALOG.items():',
      '        kb.add(types.InlineKeyboardButton(f"{v[\'title\']} — ₹{v[\'price\']}", callback_data=f"ord:{k}"))',
      '    bot.send_message(msg.chat.id, f"🚀 *BlackX Era — SMM Auto-Order Bot*\\n💰 Wallet: *₹{bal}*\\nSelect package:", parse_mode="Markdown", reply_markup=kb)',
      '',
      '@bot.message_handler(commands=["addbal"])',
      'def add_user_bal(msg):',
      '    if msg.from_user.id == OWNER_ID:',
      '        _, uid, amt = msg.text.split()',
      '        add_bal(int(uid), int(amt))',
      '        bot.reply_to(msg, f"✅ Added ₹{amt} to {uid}")',
      '',
      '@bot.callback_query_handler(func=lambda c: c.data.startswith("ord:"))',
      'def ask_target_link(call):',
      '    key = call.data.split(":", 1)[1]',
      '    item = CATALOG[key]',
      '    if get_bal(call.from_user.id) < item["price"]:',
      '        bot.answer_callback_query(call.id, f"Low balance! Needed ₹{item[\'price\']}", show_alert=True)',
      '        return',
      '    pending_links[call.from_user.id] = key',
      '    bot.send_message(call.message.chat.id, f"🔗 *{item[\'title\']}* ke liye apna Telegram/IG/YT link bhejein:", parse_mode="Markdown")',
      '',
      '@bot.message_handler(func=lambda m: m.from_user.id in pending_links)',
      'def place_smm_order(msg):',
      '    key = pending_links.pop(msg.from_user.id)',
      '    item = CATALOG[key]',
      '    res = requests.post(SMM_API_URL, data={"key": SMM_API_KEY, "action": "add", "service": item["service"], "link": msg.text.strip(), "quantity": item["qty"]}, timeout=15).json()',
      '    if res.get("order"):',
      '        add_bal(msg.from_user.id, -item["price"])',
      '        bot.reply_to(msg, f"✅ *Order Placed!*\\nOrder ID: `{res[\'order\']}`\\nQty: {item[\'qty\']}\\nCheck: `/status {res[\'order\']}`", parse_mode="Markdown")',
      '    else:',
      '        bot.reply_to(msg, f"❌ Panel Error: {res.get(\'error\', \'Check link or service ID\')}")',
      '',
      '@bot.message_handler(commands=["status"])',
      'def order_status(msg):',
      '    oid = msg.text.replace("/status", "").strip()',
      '    res = requests.post(SMM_API_URL, data={"key": SMM_API_KEY, "action": "status", "order": oid}, timeout=10).json()',
      '    bot.reply_to(msg, f"📦 Status: {res.get(\'status\')} | Remains: {res.get(\'remains\')}")',
      '',
      'print("BlackX Era — SMM Reseller Bot Running...")',
      'bot.infinity_polling()',
    ].join('\n'),
  },
  {
    filename: 'blackxera_vip_channel_access_bot.py',
    title: 'BlackX Era — VIP Channel Access Bot',
    shortLabel: '5. VIP Channel Access Bot',
    requirements: 'pip install pyTelegramBotAPI',
    summary: 'Paid private channel entry bot: UPI UTR approve par single-use invite link (member_limit=1) banata hai (zero link leak).',
    caption: '5/6 · BlackX Era — VIP Channel Access Bot (pip install pyTelegramBotAPI)',
    code: [
      '# BlackX Era — VIP Private Channel Single-Use Access Bot',
      '# File: blackxera_vip_channel_access_bot.py',
      '# Install: pip install pyTelegramBotAPI',
      '# Note: Bot ko VIP_CHANNEL_ID me "Invite Users" Admin permission dein.',
      '',
      'import telebot',
      'from telebot import types',
      '',
      'BOT_TOKEN = "YOUR_BOT_TOKEN"',
      'OWNER_ID = 123456789',
      'VIP_CHANNEL_ID = -1001234567890',
      'UPI_ID = "sihagchoudhary1@fam"',
      'FEE_INR = 200',
      '',
      'bot = telebot.TeleBot(BOT_TOKEN)',
      '',
      '@bot.message_handler(commands=["start"])',
      'def vip_welcome(msg):',
      '    bot.send_message(msg.chat.id, f"🔐 *BlackX Era — VIP Private Channel Access (₹{FEE_INR})*\\n\\nPay ₹{FEE_INR} to `{UPI_ID}` aur apna 12-digit UTR bhejein — Approve hote hi aapko 1-time personal invite link milega!", parse_mode="Markdown")',
      '',
      '@bot.message_handler(func=lambda m: m.text and m.text.strip().isdigit() and len(m.text.strip()) == 12)',
      'def verify_vip_utr(msg):',
      '    utr = msg.text.strip()',
      '    kb = types.InlineKeyboardMarkup()',
      '    kb.add(types.InlineKeyboardButton("✅ Approve & Generate 1-Time Link", callback_data=f"vipok:{msg.from_user.id}"))',
      '    bot.send_message(OWNER_ID, f"🔔 VIP Access Request\\nBuyer: {msg.from_user.id}\\nUTR: `{utr}`", parse_mode="Markdown", reply_markup=kb)',
      '    bot.reply_to(msg, "✅ UTR Owner ko bhej diya gaya hai! Approve hote hi private invite link yahin milega.")',
      '',
      '@bot.callback_query_handler(func=lambda c: c.data.startswith("vipok:"))',
      'def send_single_use_link(call):',
      '    if call.from_user.id != OWNER_ID:',
      '        return',
      '    buyer_id = int(call.data.split(":", 1)[1])',
      '    inv = bot.create_chat_invite_link(VIP_CHANNEL_ID, member_limit=1, name=f"BlackXEra_{buyer_id}")',
      '    bot.send_message(buyer_id, f"🎉 *Payment Approved!*\\nAapka single-use VIP invite link (sirf 1 baar chalega):\\n{inv.invite_link}", parse_mode="Markdown")',
      '    bot.edit_message_text(f"✅ 1-Time Link Sent to {buyer_id}", call.message.chat.id, call.message.message_id)',
      '',
      'print("BlackX Era — VIP Channel Access Bot Running...")',
      'bot.infinity_polling()',
    ].join('\n'),
  },
  {
    filename: 'blackxera_saved_messages_deliverer_bot.py',
    title: 'BlackX Era — Saved Messages Deliverer Bot',
    shortLabel: '6. Saved Messages Deliverer Bot',
    requirements: 'pip install telethon requests',
    summary: 'Personal Telegram Saved Messages ("me") se website buyers ko bina forward-tag auto-delivery karne ka userbot.',
    caption: '6/6 · BlackX Era — Saved Messages Deliverer Bot (pip install telethon requests)',
    code: [
      '# BlackX Era — Saved Messages Auto-Deliverer Bot',
      '# File: blackxera_saved_messages_deliverer_bot.py',
      '# Install: pip install telethon requests',
      '',
      'import time, requests',
      'from telethon.sync import TelegramClient',
      '',
      'API_ID = 12345678            # my.telegram.org se lein',
      'API_HASH = "YOUR_API_HASH"   # my.telegram.org se lein',
      'STORE_URL = "https://blackxera-startup.vercel.app"',
      '',
      'with TelegramClient("blackxera_owner_saved", API_ID, API_HASH) as client:',
      '    print("BlackX Era — Saved Messages Auto-Deliverer Active...")',
      '    while True:',
      '        try:',
      '            res = requests.get(f"{STORE_URL}/api/telegram/pending-orders", timeout=10).json()',
      '            for order in res.get("orders", []):',
      '                buyer = order.get("buyerTarget")',
      '                msg_ids = [int(x) for x in order.get("messageIds", []) if str(x).isdigit()]',
      '                if not buyer or not msg_ids:',
      '                    continue',
      '                client.forward_messages(buyer, msg_ids, "me")',
      '                client.send_message(buyer, f"BlackX Era — Order {order[\'orderId\']} Confirmed!\\n{order.get(\'credentialText\', \'\')}")',
      '                requests.post(f"{STORE_URL}/api/telegram/ack-order", json={"orderId": order["orderId"]}, timeout=10)',
      '                print(f"Delivered Saved Messages kit to {buyer}")',
      '        except Exception as err:',
      '            print("Error:", err)',
      '        time.sleep(5)',
    ].join('\n'),
  },
];

interface BackendCatalogItem {
  id: string;
  category: 'bundle' | 'bot' | 'panel' | 'website';
  title: string;
  shortLabel: string;
  defaultPriceInr: number;
  botIndex?: number;
  panelDetails?: string;
  websiteFilename?: string;
  websiteContent?: string;
}

const BACKEND_STORE_CATALOG: BackendCatalogItem[] = [
  {
    id: 'bundle:all-in-one',
    category: 'bundle',
    title: 'BlackXera Complete Startup Bundle (All-In-One)',
    shortLabel: 'Full Bundle (All Bots + Panels + Websites)',
    defaultPriceInr: 799,
  },
  {
    id: 'bot:blackxera-tg-account-seller',
    category: 'bot',
    title: 'BlackX Era — TG Account Selling Bot',
    shortLabel: 'TG Account Selling Bot',
    defaultPriceInr: 349,
    botIndex: 0,
  },
  {
    id: 'bot:blackxera-whatsapp-otp-seller',
    category: 'bot',
    title: 'BlackX Era — WhatsApp OTP Selling Bot',
    shortLabel: 'WhatsApp OTP Selling Bot',
    defaultPriceInr: 299,
    botIndex: 1,
  },
  {
    id: 'bot:blackxera-voting-contest',
    category: 'bot',
    title: 'BlackX Era — Voting & Contest Bot',
    shortLabel: 'Voting Contest Bot',
    defaultPriceInr: 229,
    botIndex: 2,
  },
  {
    id: 'bot:blackxera-smm-reseller',
    category: 'bot',
    title: 'BlackX Era — SMM Auto-Reseller Bot',
    shortLabel: 'SMM Auto-Reseller Bot',
    defaultPriceInr: 279,
    botIndex: 3,
  },
  {
    id: 'bot:blackxera-vip-access',
    category: 'bot',
    title: 'BlackX Era — VIP Channel Access Bot',
    shortLabel: 'VIP Channel Access Bot',
    defaultPriceInr: 219,
    botIndex: 4,
  },
  {
    id: 'bot:blackxera-saved-msg',
    category: 'bot',
    title: 'BlackX Era — Saved Messages Deliverer',
    shortLabel: 'Saved Messages Deliverer',
    defaultPriceInr: 299,
    botIndex: 5,
  },
  {
    id: 'panel:lzt-market',
    category: 'panel',
    title: 'Lolzteam (LZT.Market) + Escrow Setup',
    shortLabel: 'Lolzteam / LZT.Market',
    defaultPriceInr: 299,
    panelDetails:
      'DIRECT LINK: https://lzt.market/telegram/\nHOW TO USE: Filter me "No Spamblock + 2FA Off/Included" select karein -> $1-$5 USDT/LTC deposit karke 1st account test karein -> Login karte hi Settings > Devices clean karke 2FA lagayein.',
  },
  {
    id: 'panel:hstock',
    category: 'panel',
    title: 'HStock.org — $1 Low Deposit Panel',
    shortLabel: 'HStock ($1 Min)',
    defaultPriceInr: 249,
    panelDetails:
      'DIRECT LINK: https://hstock.org\nHOW TO USE: Sasta Lolzteam alternative (~$1-$2 crypto top-up). Telegram TData/Session select karke instant ZIP download karein aur @SpamBot par check karein.',
  },
  {
    id: 'panel:darkstore',
    category: 'panel',
    title: 'DarkStore.su — $0.50 Min Deposit Shop',
    shortLabel: 'DarkStore ($0.50 Min)',
    defaultPriceInr: 249,
    panelDetails:
      'DIRECT LINK: https://darkstore.store\nHOW TO USE: Cheapest $0.50 min deposit store ($0.25-$0.60 fresh TG/IG/WA accounts). Instant TXT/ZIP stock checkout.',
  },
  {
    id: 'panel:dragonsim',
    category: 'panel',
    title: 'DragonSIM + 5SIM / SMS-Activate OTP',
    shortLabel: 'DragonSIM & 5SIM OTP',
    defaultPriceInr: 279,
    panelDetails:
      'DIRECT LINKS: https://dragonsim.net | https://5sim.net | https://sms-activate.io\nHOW TO USE: Profile se API Key copy karke WhatsApp OTP Selling Bot me dalein. OTP na aane par 0rs charge / auto-refund milta hai.',
  },
  {
    id: 'panel:accsmarket',
    category: 'panel',
    title: 'AccsMarket + Multi-App Reseller Kit',
    shortLabel: 'AccsMarket Aged IDs',
    defaultPriceInr: 249,
    panelDetails:
      'DIRECT LINK: https://accsmarket.com\nHOW TO USE: Country/Age filter lagakar Gmail/IG/FB aged accounts $3-$5 test balance se buy karein aur 24-48h warm up karein.',
  },
  {
    id: 'panel:smm-wholesale',
    category: 'panel',
    title: 'Wholesale SMM Panels (JAP + Peakerr)',
    shortLabel: 'SMM JAP & Peakerr',
    defaultPriceInr: 219,
    panelDetails:
      'DIRECT LINKS: https://justanotherpanel.com | https://peakerr.com\nHOW TO USE: ₹50-₹100 add karke "30D/60D Non-Drop Refill" Service ID pick karein aur Drip-Feed ON rakhkar API Key se automate karein.',
  },
  {
    id: 'website:blackxera-storefront',
    category: 'website',
    title: 'BlackXera Startup Storefront Website',
    shortLabel: 'BlackXera Full Web Store',
    defaultPriceInr: 599,
    websiteFilename: 'blackxera_storefront_deploy_guide.txt',
    websiteContent: [
      'BLACKX ERA FULL STOREFRONT WEBSITE PACK (React + Express + Vercel Serverless)',
      '1) Built-in Telegram Bot UI + Storefront + Wallet Recharge + Admin Panel (Price/Channel/Order Controls)',
      '2) Quick Deploy: Import project on Vercel -> Set ADMIN_PASSWORD, TELEGRAM_BOT_TOKEN, OWNER_UPI_ID -> Live 24/7.',
      '3) Support: @DEVELOPERxEra',
    ].join('\n'),
  },
  {
    id: 'website:smm-reseller-site',
    category: 'website',
    title: 'BlackXera SMM & Followers Order Website',
    shortLabel: 'SMM Order HTML Website',
    defaultPriceInr: 399,
    websiteFilename: 'blackxera_smm_order_website.html',
    websiteContent:
      '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BlackX Era SMM Store</title><style>body{background:#090b10;color:#fff;font-family:sans-serif;padding:24px}.box{max-width:560px;margin:auto;background:#111622;padding:22px;border-radius:14px}input,select,button{width:100%;padding:10px;margin:8px 0;border-radius:8px;border:1px solid #2d3748;background:#090b10;color:#fff}button{background:#10b981;color:#04120c;font-weight:700;border:0;cursor:pointer}</style></head><body><div class="box"><h2>BlackX Era — SMM Order Store</h2><select id="s"><option value="85">TG Members ₹85/1K</option><option value="65">IG Followers ₹65/1K</option></select><input id="l" placeholder="Channel/Profile URL"><input id="u" placeholder="12-Digit UPI UTR"><button onclick="location.href=\'https://t.me/BlackXeraDeliveryBot?start=\'+document.getElementById(\'u\').value">Confirm in Bot</button></div></body></html>',
  },
  {
    id: 'website:tg-session-shop',
    category: 'website',
    title: 'BlackXera TG Account & Session Shop Web',
    shortLabel: 'TG Shop HTML Website',
    defaultPriceInr: 399,
    websiteFilename: 'blackxera_account_shop_website.html',
    websiteContent:
      '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BlackX Era Account Shop</title><style>body{background:#080a0f;color:#fff;font-family:sans-serif;padding:24px}.card{max-width:480px;margin:14px auto;background:#11151d;padding:18px;border-radius:12px;border:1px solid #262d3d}a{display:inline-block;margin-top:10px;padding:10px 14px;background:#10b981;color:#04120c;text-decoration:none;border-radius:8px;font-weight:700}</style></head><body><div class="card"><h3>Aged TG Account (TData + 2FA) — ₹249</h3><a href="https://t.me/BlackXeraDeliveryBot?start=buy_tg">Buy via Bot</a></div><div class="card"><h3>WhatsApp OTP (+91/+62) — ₹219</h3><a href="https://t.me/BlackXeraDeliveryBot?start=buy_wa">Buy via Bot</a></div></body></html>',
  },
];

function getBackendCatalogItem(itemId?: string): BackendCatalogItem {
  if (itemId) {
    const exact = BACKEND_STORE_CATALOG.find((x) => x.id === itemId);
    if (exact) return exact;
  }
  return BACKEND_STORE_CATALOG[0];
}

function getLiveCatalogItemPrice(store: HubStore, itemId?: string): number {
  const item = getBackendCatalogItem(itemId);
  if (item.id === 'bundle:all-in-one') {
    const base =
      store.settings.startupPriceInr && store.settings.startupPriceInr >= 200
        ? Math.round(store.settings.startupPriceInr)
        : item.defaultPriceInr;
    return Math.max(200, base);
  }
  const custom = store.settings.itemPrices?.[item.id];
  if (typeof custom === 'number' && custom >= 200) {
    return Math.round(custom);
  }
  return Math.max(200, item.defaultPriceInr);
}

function findWalletUserAccount(
  store: HubStore,
  opts: { gmail?: string; chatId?: string; telegram?: string }
): StartupAccountRecord | undefined {
  const users = Array.isArray(store.startupUsers) ? store.startupUsers : [];
  const cleanGmail = (opts.gmail || '').trim().toLowerCase();
  if (cleanGmail) {
    const byGmail = users.find((u) => u.gmail.toLowerCase() === cleanGmail);
    if (byGmail) return byGmail;
  }
  const cleanChatId = (opts.chatId || '').trim();
  const cleanTg = (opts.telegram || '').replace(/^@/, '').trim().toLowerCase();
  if (cleanChatId || cleanTg) {
    const subs = Array.isArray(store.telegramSubscribers) ? store.telegramSubscribers : [];
    const subMatch = cleanChatId ? subs.find((s) => s.chatId === cleanChatId) : undefined;
    const subUser = (subMatch?.username || '').replace(/^@/, '').trim().toLowerCase();
    return users.find((u) => {
      const utg = (u.telegramId || '').replace(/^@/, '').trim().toLowerCase();
      if (!utg) return false;
      if (cleanChatId && utg === cleanChatId) return true;
      if (cleanTg && utg === cleanTg) return true;
      if (subUser && utg === subUser) return true;
      return false;
    });
  }
  return undefined;
}

function resolveWalletStorageKey(
  store: HubStore,
  opts: { gmail?: string; chatId?: string; telegram?: string }
): string {
  const cleanChatId = (opts.chatId || '').trim();
  if (cleanChatId) return `chat:${cleanChatId}`;
  const cleanTg = (opts.telegram || '').replace(/^@/, '').trim().toLowerCase();
  if (cleanTg) {
    if (/^-?\d+$/.test(cleanTg)) return `chat:${cleanTg}`;
    const subs = Array.isArray(store.telegramSubscribers) ? store.telegramSubscribers : [];
    const sub = subs.find((s) => s.username && s.username.toLowerCase() === cleanTg);
    if (sub) return `chat:${sub.chatId}`;
    return `tg:${cleanTg}`;
  }
  const cleanGmail = (opts.gmail || '').trim().toLowerCase();
  return cleanGmail ? `gmail:${cleanGmail}` : '';
}

function getUserWalletBalance(
  store: HubStore,
  opts: { gmail?: string; chatId?: string; telegram?: string }
): number {
  const bw = store.botWallets || {};
  const userAcc = findWalletUserAccount(store, opts);
  const botKey = resolveWalletStorageKey(store, opts);
  let total = Math.max(0, Math.round(userAcc?.walletBalanceInr || 0));

  if (userAcc) {
    // Merge any bot wallet credits linked to user's Telegram into their primary account
    const uKeyByChat = resolveWalletStorageKey(store, { telegram: userAcc.telegramId, chatId: opts.chatId });
    const keysToMerge = Array.from(new Set([botKey, uKeyByChat].filter(Boolean)));
    for (const k of keysToMerge) {
      if (typeof bw[k] === 'number' && bw[k] > 0) {
        total += Math.round(bw[k]);
        delete bw[k];
      }
    }
    userAcc.walletBalanceInr = total;
  } else if (botKey && typeof bw[botKey] === 'number' && bw[botKey] > 0) {
    total += Math.round(bw[botKey]);
  }
  return total;
}

function adjustUserWalletBalance(
  store: HubStore,
  opts: { gmail?: string; chatId?: string; telegram?: string },
  deltaInr: number
): number {
  const cur = getUserWalletBalance(store, opts);
  const next = Math.max(0, Math.round(cur + deltaInr));
  const userAcc = findWalletUserAccount(store, opts);
  if (userAcc) {
    userAcc.walletBalanceInr = next;
    return next;
  }
  if (!store.botWallets) store.botWallets = {};
  const botKey = resolveWalletStorageKey(store, opts);
  if (botKey) {
    store.botWallets[botKey] = next;
  }
  return next;
}

function buildDeliveredTextForOrder(store: HubStore, order: StartupPurchaseRecord): string {
  const item = getBackendCatalogItem(order.itemId);
  if (!order.itemId || item.id === 'bundle:all-in-one') {
    return buildTelegramFullKitText(store, order);
  }
  const lines = [
    `${store.settings.brandName} · ORDER VERIFIED (${order.orderId})`,
    `Item: ${item.title}`,
    `Buyer: ${order.buyerName} (${order.buyerGmail})`,
    `Paid: ₹${order.amountInr} | UTR: ${order.utr}`,
    ``,
  ];
  if (item.panelDetails) {
    lines.push(`PRIVATE PANEL LINKS & SETUP GUIDE:`, item.panelDetails, ``);
  } else if (typeof item.botIndex === 'number') {
    const script = BLACKXERA_DELIVERABLE_PY_SCRIPTS[item.botIndex];
    lines.push(
      `BOT FILE UNLOCKED: ${script.filename}`,
      `Install: ${script.requirements}`,
      `Setup: Is chat me neeche .py file bhej di gayi hai — Termux/PC par run karein (/howto).`,
      ``
    );
  } else if (item.websiteFilename) {
    lines.push(
      `WEBSITE UNLOCKED: ${item.websiteFilename}`,
      `Setup: Website template file neeche chat me bhej di gayi hai. Apna Bot Username dalkar Vercel/GitHub Pages par 10s me live karein!`,
      ``
    );
  }
  lines.push(`Official Support: ${store.settings.ownerHandle || '@DEVELOPERxEra'}`);
  return lines.join('\n');
}

async function sendSingleBotScriptFile(
  token: string,
  chatId: string,
  item: (typeof BLACKXERA_DELIVERABLE_PY_SCRIPTS)[number]
): Promise<boolean> {
  if (!token || !chatId || !item) return false;
  try {
    const form = new FormData();
    form.set('chat_id', chatId);
    form.set('caption', item.caption);
    form.set('document', new Blob([item.code], { type: 'text/x-python' }), item.filename);
    const res = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
      method: 'POST',
      body: form,
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

async function sendWebsiteTemplateFile(
  token: string,
  chatId: string,
  filename: string,
  content: string,
  caption: string
): Promise<boolean> {
  if (!token || !chatId || !filename) return false;
  try {
    const form = new FormData();
    form.set('chat_id', chatId);
    form.set('caption', caption);
    form.set(
      'document',
      new Blob([content], { type: filename.endsWith('.html') ? 'text/html' : 'text/plain' }),
      filename
    );
    const res = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
      method: 'POST',
      body: form,
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

async function sendTelegramBotScriptFiles(token: string, chatId: string): Promise<number> {
  if (!token || !chatId) return 0;
  let sentCount = 0;
  for (const item of BLACKXERA_DELIVERABLE_PY_SCRIPTS) {
    const ok = await sendSingleBotScriptFile(token, chatId, item);
    if (ok) sentCount += 1;
  }
  return sentCount;
}

async function sendTelegramMessageWithMarkup(
  token: string,
  chatId: string,
  text: string,
  inlineKeyboard: Array<Array<{ text: string; callback_data?: string; url?: string }>>
): Promise<boolean> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        reply_markup: { inline_keyboard: inlineKeyboard },
      }),
    });
    const d = (await res.json().catch(() => ({}))) as { ok?: boolean };
    return Boolean(d.ok);
  } catch {
    return false;
  }
}

function buildBotUserSnapshot(
  store: HubStore,
  chatId: string,
  meta?: { firstName?: string; username?: string; userAcc?: StartupAccountRecord; isOwner?: boolean }
) {
  const subs = Array.isArray(store.telegramSubscribers) ? store.telegramSubscribers : [];
  const sub = subs.find((s) => s.chatId === chatId);
  const uname = (meta?.username || sub?.username || '').replace(/^@/, '').trim();
  const userAcc =
    meta?.userAcc ||
    findWalletUserAccount(store, { chatId, telegram: uname });
  const displayName =
    meta?.firstName ||
    userAcc?.name ||
    sub?.firstName ||
    (uname ? `@${uname}` : `User ${chatId.slice(-4)}`);
  const balanceInr = getUserWalletBalance(store, {
    gmail: userAcc?.gmail,
    chatId,
    telegram: uname,
  });
  const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
  const cleanUserLower = uname.toLowerCase();
  const unlockedCount = orders.filter((o) => {
    if (o.status !== 'verified') return false;
    const tg = (o.buyerTelegram || '').trim().toLowerCase().replace(/^@/, '');
    return (
      o.buyerChatId === chatId ||
      tg === chatId ||
      (cleanUserLower && tg === cleanUserLower) ||
      (userAcc && o.buyerGmail && o.buyerGmail.toLowerCase() === userAcc.gmail.toLowerCase())
    );
  }).length;
  return {
    displayName,
    username: uname,
    userAcc,
    balanceInr,
    unlockedCount,
  };
}

async function sendBuyerStoreMenu(
  token: string,
  store: HubStore,
  chatId: string,
  customHeading?: string,
  opts?: { isOwner?: boolean; firstName?: string; username?: string; userAcc?: StartupAccountRecord }
): Promise<void> {
  const bundlePrice = getLiveCatalogItemPrice(store, 'bundle:all-in-one');
  const brand = store.settings.brandName || 'BlackXera Delivery Hub';
  const ownerHandle = store.settings.ownerHandle || '@DEVELOPERxEra';
  const snap = buildBotUserSnapshot(store, chatId, opts);
  const isOwnerFlag = Boolean(opts?.isOwner);

  const profileCard = [
    `⚡ ${brand} — Official Store`,
    ``,
    `👤 Name: ${snap.displayName}`,
    `🆔 Account ID: ${chatId}`,
    `💰 Wallet Balance: ₹${snap.balanceInr}`,
    `🔓 Unlocked Items: ${snap.unlockedCount}`,
    ``,
    `Neeche se Wallet Recharge karein ya Bot Codes / Panels / Websites alag-alag ya Full Pack (₹${bundlePrice}) me unlock karein:`,
    `• 🤖 6 BlackX Era .py Bot Codes`,
    `• 🔥 6 Verified Cheap Panels (Lolzteam / HStock / DarkStore / SMM / OTP)`,
    `• 🌐 3 Deployable Websites · Support: ${ownerHandle}`,
  ].join('\n');

  const textBody = customHeading ? `${customHeading}\n\n${profileCard}` : profileCard;

  const keyboard: Array<Array<{ text: string; callback_data?: string; url?: string }>> = [
    [
      {
        text: `💳 Recharge Wallet (Bal: ₹${snap.balanceInr} · Min ₹200)`,
        callback_data: 'bot_recharge',
      },
    ],
    [
      {
        text: `💎 Buy Full All-In-One Pack (₹${bundlePrice})`,
        callback_data: 'buyitem:bundle:all-in-one',
      },
    ],
    [
      { text: '🤖 Buy Bot Codes', callback_data: 'cat:bot' },
      { text: '🔥 Buy Panels', callback_data: 'cat:panel' },
    ],
    [
      { text: '🌐 Buy Websites', callback_data: 'cat:website' },
      { text: '📦 My Orders & Files', callback_data: 'bot_myorders' },
    ],
    [
      { text: '👤 Wallet & Profile', callback_data: 'bot_profile' },
      { text: '📖 Guide / Rules', callback_data: 'bot_howto' },
    ],
  ];

  if (isOwnerFlag) {
    keyboard.push([{ text: '🔐 Owner Admin Panel (Owner Only)', callback_data: 'adm:menu' }]);
  }

  await sendTelegramMessageWithMarkup(token, chatId, textBody, keyboard);
}

async function sendOwnerCommandMenu(
  token: string,
  store: HubStore,
  chatId: string
): Promise<void> {
  const items = Array.isArray(store.telegramVaultItems) ? store.telegramVaultItems : [];
  const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
  const recharges = Array.isArray(store.walletRecharges) ? store.walletRecharges : [];
  const knownChCount = Array.isArray(store.knownChannels) ? store.knownChannels.length : 0;
  const savedChCount = parseChannelsList(store.settings.broadcastChannels || '').length;
  const verifiedCount = orders.filter((o) => o.status === 'verified').length;
  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;
  const pendingRechargesCount = recharges.filter((r) => r.status === 'pending').length;
  const bundlePrice = getLiveCatalogItemPrice(store, 'bundle:all-in-one');

  await sendTelegramMessageWithMarkup(
    token,
    chatId,
    [
      `🔐 OWNER ADMIN PANEL (Restricted)`,
      `Owner Chat ID: ${chatId} · Bundle Price: ₹${bundlePrice}`,
      `• ⏳ Pending Orders: ${pendingOrdersCount}`,
      `• 💳 Pending Recharges: ${pendingRechargesCount}`,
      `• ✅ Verified Orders: ${verifiedCount}`,
      `• 📢 Connected Channels: ${knownChCount + savedChCount}`,
      `• 📁 Vault Files: ${items.length}`,
      ``,
      `Owner Commands:`,
      `/setprice <itemId> <₹200+> | /addbal <@user|chatId> <₹amt>`,
      `/addorder <@user|gmail> [itemId] [₹] | /pending | /recharges`,
      `/addchannel @ch1 | /postchannels | /vault | /clearvault`,
    ].join('\n'),
    [
      [
        { text: `⏳ Pending Orders (${pendingOrdersCount})`, callback_data: 'adm:pending' },
        { text: `💳 Pending Recharges (${pendingRechargesCount})`, callback_data: 'adm:recharges' },
      ],
      [
        { text: '💰 Live Prices & IDs (Min ₹200)', callback_data: 'adm:prices' },
        { text: '📢 Post Website to Channels', callback_data: 'adm:channels' },
      ],
      [{ text: '📦 Send Me All 6 BlackX Era .py Files', callback_data: 'adm:sendcodes' }],
      [{ text: '👀 Storefront & Recharge Menu', callback_data: 'buyer_menu' }],
    ]
  );
}

async function sendUnlockedKitAndBotMenu(token: string, chatId: string): Promise<void> {
  const sig = signChatAccess(chatId);
  await sendTelegramMessageWithMarkup(
    token,
    chatId,
    `📦 All 6 BlackX Era .py Files & Panels Ready!\nKisi bhi bot file ko turant re-download karne ya Termux/PC setup guide dekhne ke liye neeche click karein:`,
    [
      [
        { text: '1️⃣ TG Account Selling Bot', callback_data: `dlpy:0:${sig}` },
        { text: '2️⃣ WhatsApp OTP Bot', callback_data: `dlpy:1:${sig}` },
      ],
      [
        { text: '3️⃣ Voting Contest Bot', callback_data: `dlpy:2:${sig}` },
        { text: '4️⃣ SMM Reseller Bot', callback_data: `dlpy:3:${sig}` },
      ],
      [
        { text: '5️⃣ VIP Channel Access Bot', callback_data: `dlpy:4:${sig}` },
        { text: '6️⃣ Saved Msg Deliverer', callback_data: `dlpy:5:${sig}` },
      ],
      [
        { text: '📦 Re-Send All 6 .py Files', callback_data: `dlpy:all:${sig}` },
        { text: '📖 How To Run on Phone/PC', callback_data: 'bot_howto' },
      ],
    ]
  );
}

async function sendUpiQrCheckoutInBot(
  token: string,
  store: HubStore,
  chatId: string,
  itemArg?: BackendCatalogItem
): Promise<void> {
  const targetItem = itemArg || getBackendCatalogItem('bundle:all-in-one');
  const price = getLiveCatalogItemPrice(store, targetItem.id);
  const upiId = (store.settings.upiId || process.env.OWNER_UPI_ID || 'sihagchoudhary1@fam').trim();
  const brand = store.settings.brandName || 'BlackXera Startup';
  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(brand)}&am=${price}&cu=INR`;
  const snap = buildBotUserSnapshot(store, chatId);

  if (!store.pendingBotSelections) store.pendingBotSelections = {};
  store.pendingBotSelections[chatId] = {
    itemId: targetItem.id,
    title: targetItem.title,
    amountInr: price,
  };

  const caption = [
    `💳 PAY ₹${price} — ${targetItem.title.toUpperCase()}`,
    `Your Wallet Balance: ₹${snap.balanceInr}`,
    ``,
    `UPI ID: ${upiId}`,
    `Exact Amount: ₹${price} Only`,
    ``,
    snap.balanceInr >= price
      ? `✅ Aapke Wallet me ₹${snap.balanceInr} hai — neeche "Pay Using Wallet" dabakar 1 second me unlock karein, YA UPI QR scan karke 12-digit UTR bhejein.`
      : `Pay karne ke baad apna exact 12-digit UTR number seedha is chat me reply bhejein (Example: 432198765432).`,
    ``,
    `Owner approve karte hi Bot turant aapke "${targetItem.shortLabel}" files/links yahin bhej dega!`,
  ].join('\n');

  const inlineRows: Array<Array<{ text: string; callback_data?: string }>> = [];
  if (snap.balanceInr >= price) {
    inlineRows.push([
      {
        text: `💰 Pay ₹${price} Using Wallet (Bal: ₹${snap.balanceInr})`,
        callback_data: `walletbuy:${targetItem.id}`,
      },
    ]);
  } else {
    inlineRows.push([
      {
        text: `💳 Recharge Wallet First (Need ₹${price - snap.balanceInr} more)`,
        callback_data: 'bot_recharge',
      },
    ]);
  }
  inlineRows.push([{ text: '⬅️ Back to Menu', callback_data: 'buyer_menu' }]);

  try {
    const pngBuffer = await QRCode.toBuffer(upiUri, {
      width: 340,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' },
    });
    const form = new FormData();
    form.set('chat_id', chatId);
    form.set('caption', caption);
    form.set('photo', new Blob([new Uint8Array(pngBuffer)], { type: 'image/png' }), 'blackxera_upi_qr.png');
    form.set('reply_markup', JSON.stringify({ inline_keyboard: inlineRows }));
    const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
      method: 'POST',
      body: form,
    });
    const d = (await res.json().catch(() => ({}))) as { ok?: boolean };
    if (d.ok) return;
  } catch {
    // fallback to text message
  }

  await sendTelegramMessageWithMarkup(token, chatId, caption, inlineRows);
}

async function sendUpiQrRechargeInBot(
  token: string,
  store: HubStore,
  chatId: string,
  amountRaw: number,
  meta?: { firstName?: string; username?: string }
): Promise<void> {
  const amountInr = Math.max(200, Math.round(amountRaw || 200));
  const upiId = (store.settings.upiId || process.env.OWNER_UPI_ID || 'sihagchoudhary1@fam').trim();
  const brand = store.settings.brandName || 'BlackXera Delivery Hub';
  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(brand)}&am=${amountInr}&cu=INR`;
  const snap = buildBotUserSnapshot(store, chatId, meta);

  if (!store.pendingBotRecharges) store.pendingBotRecharges = {};
  store.pendingBotRecharges[chatId] = {
    amountInr,
    createdAt: Date.now(),
  };

  const caption = [
    `💳 WALLET RECHARGE — ₹${amountInr} (Min ₹200)`,
    ``,
    `UPI ID: ${upiId}`,
    `Exact Amount: ₹${amountInr} Only`,
    `Current Balance: ₹${snap.balanceInr}`,
    ``,
    `Pay karne ke baad apna 12-digit UTR number seedha is chat me reply bhejein.`,
    `Owner approve karte hi ₹${amountInr} aapke BlackXera Wallet me add ho jayega!`,
  ].join('\n');

  try {
    const pngBuffer = await QRCode.toBuffer(upiUri, {
      width: 340,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' },
    });
    const form = new FormData();
    form.set('chat_id', chatId);
    form.set('caption', caption);
    form.set('photo', new Blob([new Uint8Array(pngBuffer)], { type: 'image/png' }), 'blackxera_recharge_qr.png');
    form.set(
      'reply_markup',
      JSON.stringify({
        inline_keyboard: [[{ text: '⬅️ Back to Menu', callback_data: 'buyer_menu' }]],
      })
    );
    const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
      method: 'POST',
      body: form,
    });
    const d = (await res.json().catch(() => ({}))) as { ok?: boolean };
    if (d.ok) return;
  } catch {
    // fallback
  }

  await sendTelegramMessageWithMarkup(token, chatId, caption, [
    [{ text: '⬅️ Back to Menu', callback_data: 'buyer_menu' }],
  ]);
}

async function notifyOwnerPendingRechargeInTelegram(
  store: HubStore,
  recharge: WalletRechargeRecord
): Promise<{ sent: boolean; error?: string }> {
  const token = (
    store.settings.telegramBotToken ||
    process.env.TELEGRAM_BOT_TOKEN ||
    ''
  ).trim();
  const ownerChatId = resolveOwnerTelegramChatId(store);
  if (!token || !token.includes(':') || !ownerChatId) {
    return {
      sent: false,
      error: !ownerChatId ? 'Owner Chat ID not linked yet' : 'Bot token missing',
    };
  }

  const buyerChat =
    recharge.buyerChatId ||
    resolveBuyerTelegramChatId(store, {
      orderId: recharge.rechargeId,
      buyerName: recharge.buyerName,
      buyerGmail: recharge.buyerGmail,
      buyerTelegram: recharge.buyerTelegram,
      buyerChatId: recharge.buyerChatId,
      appFocus: 'Wallet Recharge',
      utr: recharge.utr,
      amountInr: recharge.amountInr,
      status: 'pending',
      deliveredDirect: false,
      createdAt: recharge.createdAt,
      timestamp: recharge.timestamp,
    }) ||
    'N/A';

  const text = [
    `💳 NEW WALLET RECHARGE REQUEST (₹${recharge.amountInr})`,
    `RechargeID: ${recharge.rechargeId}`,
    `Buyer: ${recharge.buyerName}`,
    `Gmail: ${recharge.buyerGmail || 'N/A'}`,
    `BuyerTG: ${recharge.buyerTelegram}`,
    `BuyerChatID: ${buyerChat}`,
    `UTR: ${recharge.utr}`,
    `Amount: ₹${recharge.amountInr}`,
    `Time: ${recharge.createdAt}`,
    ``,
    `FamPay / UPI par ₹${recharge.amountInr} check karke Approve dabayein (client ke wallet me balance add ho jayega):`,
  ].join('\n');

  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: ownerChatId,
        text,
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: `✅ Approve & Add ₹${recharge.amountInr}`,
                callback_data: `approverch:${recharge.rechargeId}`,
              },
              {
                text: '❌ Reject UTR',
                callback_data: `revokerch:${recharge.rechargeId}`,
              },
            ],
          ],
        },
      }),
    });
    const d = (await r.json()) as { ok?: boolean; description?: string };
    return { sent: Boolean(d.ok), error: d.description };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : 'Telegram request failed',
    };
  }
}

async function applyRechargeStatus(
  store: HubStore,
  recharge: WalletRechargeRecord,
  nextStatus: 'verified' | 'pending' | 'revoked',
  source: 'admin' | 'webhook' | 'imap' | 'none'
): Promise<number> {
  const prevStatus = recharge.status;
  recharge.status = nextStatus;
  recharge.verifiedBy = nextStatus === 'verified' ? source : 'none';
  recharge.note =
    nextStatus === 'verified'
      ? `Wallet credited with ₹${recharge.amountInr} (${source}).`
      : nextStatus === 'revoked'
      ? 'Recharge rejected (payment not received).'
      : 'Waiting Owner confirmation.';

  let updatedBalance = getUserWalletBalance(store, {
    gmail: recharge.buyerGmail,
    chatId: recharge.buyerChatId,
    telegram: recharge.buyerTelegram,
  });

  if (prevStatus !== 'verified' && nextStatus === 'verified') {
    updatedBalance = adjustUserWalletBalance(
      store,
      {
        gmail: recharge.buyerGmail,
        chatId: recharge.buyerChatId,
        telegram: recharge.buyerTelegram,
      },
      recharge.amountInr
    );
    const token = (store.settings.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || '').trim();
    const targetChat =
      recharge.buyerChatId ||
      resolveBuyerTelegramChatId(store, {
        orderId: recharge.rechargeId,
        buyerName: recharge.buyerName,
        buyerGmail: recharge.buyerGmail,
        buyerTelegram: recharge.buyerTelegram,
        appFocus: 'Wallet Recharge',
        utr: recharge.utr,
        amountInr: recharge.amountInr,
        status: 'verified',
        deliveredDirect: false,
        createdAt: recharge.createdAt,
        timestamp: recharge.timestamp,
      });
    if (token && token.includes(':') && targetChat) {
      await sendTelegramMessageWithMarkup(
        token,
        targetChat,
        `✅ WALLET RECHARGE APPROVED!\n\n+₹${recharge.amountInr} (UTR ${recharge.utr}) aapke BlackXera Wallet me add ho gaye hain.\n💰 New Balance: ₹${updatedBalance}\n\nAb aap 1 click me koi bhi Bot Code, Panel ya Website instantly kharid sakte hain!`,
        [
          [{ text: '🛒 Open Store Menu', callback_data: 'buyer_menu' }],
          [{ text: '🤖 Buy Bot Codes', callback_data: 'cat:bot' }],
        ]
      ).catch(() => undefined);
    }
  } else if (prevStatus === 'verified' && nextStatus === 'revoked') {
    updatedBalance = adjustUserWalletBalance(
      store,
      {
        gmail: recharge.buyerGmail,
        chatId: recharge.buyerChatId,
        telegram: recharge.buyerTelegram,
      },
      -recharge.amountInr
    );
  }

  return updatedBalance;
}

function getWebhookCfgSecretKey(): Buffer {
  const rawSecret =
    process.env.WEBHOOK_CFG_SECRET ||
    process.env.ADMIN_PASSWORD ||
    'blackxera-stateless-webhook-v1-2026';
  return crypto.createHash('sha256').update(rawSecret).digest();
}

function signChatAccess(chatId: string): string {
  return crypto
    .createHmac('sha256', getWebhookCfgSecretKey())
    .update(`bx-chat-access:${chatId.trim()}`)
    .digest('base64url')
    .slice(0, 12);
}

function encryptWebhookCfg(payload: { t: string; u?: string; o?: string }): string {
  const key = getWebhookCfgSecretKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString('base64url');
}

function decryptWebhookCfg(raw: string): { t: string; u?: string; o?: string } | null {
  try {
    if (!raw) return null;
    const buf = Buffer.from(raw.trim(), 'base64url');
    if (buf.length < 30) return null;
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const data = buf.subarray(28);
    const decipher = crypto.createDecipheriv('aes-256-gcm', getWebhookCfgSecretKey(), iv);
    decipher.setAuthTag(tag);
    const dec = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(dec) as { t?: string; u?: string; o?: string };
    if (!parsed || typeof parsed.t !== 'string' || !parsed.t.includes(':')) return null;
    return { t: parsed.t.trim(), u: parsed.u?.trim(), o: parsed.o?.trim() };
  } catch {
    return null;
  }
}

function normalizeChannelTarget(raw: string): string {
  let clean = raw.trim();
  if (!clean) return '';
  clean = clean.replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '').replace(/\/+$/, '');
  if (!clean) return '';
  if (/^-100\d+$/.test(clean) || /^-\d+$/.test(clean)) return clean;
  if (clean.startsWith('+') || clean.toLowerCase().startsWith('joinchat/')) return '';
  clean = clean.split('?')[0].split('/')[0];
  if (!clean) return '';
  return clean.startsWith('@') ? clean : `@${clean}`;
}

function parseChannelsList(raw: string): string[] {
  const tokens = raw
    .split(/[\n,;]+|\s+/)
    .map((s) => normalizeChannelTarget(s))
    .filter(Boolean);
  return Array.from(new Set(tokens));
}

function upsertKnownChannel(store: HubStore, entry: KnownChannelRecord): void {
  const list = Array.isArray(store.knownChannels) ? store.knownChannels : [];
  store.knownChannels = [
    entry,
    ...list.filter((c) => c.chatId !== entry.chatId),
  ].slice(0, 100);
}

async function broadcastWebsiteToChannels(
  store: HubStore,
  options: {
    websiteUrl: string;
    customMessage?: string;
    explicitChannels?: string[];
  }
): Promise<{
  totalAttempted: number;
  sentCount: number;
  results: { channel: string; ok: boolean; error?: string; messageId?: number }[];
}> {
  const token = (
    store.settings.telegramBotToken ||
    process.env.TELEGRAM_BOT_TOKEN ||
    ''
  ).trim();
  if (!token || !token.includes(':')) {
    return { totalAttempted: 0, sentCount: 0, results: [] };
  }

  const savedChannels = parseChannelsList(
    store.settings.broadcastChannels || process.env.TELEGRAM_BROADCAST_CHANNELS || ''
  );
  const autoChannels = (Array.isArray(store.knownChannels) ? store.knownChannels : [])
    .filter((c) => c.status !== 'left' && c.status !== 'kicked')
    .map((c) => c.chatId);
  const targets = Array.from(
    new Set([
      ...(options.explicitChannels || []).map((c) => normalizeChannelTarget(c)).filter(Boolean),
      ...savedChannels,
      ...autoChannels,
    ])
  );

  const siteUrl = options.websiteUrl.trim() || 'https://blackxera-startup.vercel.app';
  const bundlePrice = getLiveCatalogItemPrice(store, 'bundle:all-in-one');
  const defaultPromo = [
    `🚀 ${store.settings.brandName || 'BlackXera Delivery Hub'} — Live Portal`,
    ``,
    `Apna complete digital selling startup start karein (Full All-In-One Pack ₹${bundlePrice} · Single items ₹219 se start):`,
    `- Wholesale Real & Cheap Panels (SMM, OTP, Lolzteam-style LZT/HStock/DarkStore TG Accounts)`,
    `- All 6 BlackX Era Ready Python Bots (.py Files Included)`,
    `- Instant Wallet Recharge + Auto Bot Delivery`,
    ``,
    `Open Website: ${siteUrl}`,
    `Support: ${store.settings.ownerHandle || '@DEVELOPERxEra'}`,
  ].join('\n');

  const textBody = (options.customMessage || '').trim() || defaultPromo;
  const results: { channel: string; ok: boolean; error?: string; messageId?: number }[] = [];

  for (const target of targets) {
    try {
      const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: target,
          text: textBody,
          disable_web_page_preview: false,
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: `🚀 Open BlackXera Store (Full Pack ₹${bundlePrice})`,
                  url: siteUrl,
                },
              ],
            ],
          },
        }),
      });
      const data = (await r.json()) as {
        ok?: boolean;
        description?: string;
        result?: { message_id?: number };
      };
      results.push({
        channel: target,
        ok: Boolean(data.ok),
        error: data.ok ? undefined : data.description || 'Failed to post (make sure Bot is Admin)',
        messageId: data.result?.message_id,
      });
    } catch (err) {
      results.push({
        channel: target,
        ok: false,
        error: err instanceof Error ? err.message : 'Request failed',
      });
    }
  }

  return {
    totalAttempted: targets.length,
    sentCount: results.filter((x) => x.ok).length,
    results,
  };
}

function resolveBuyerTelegramChatId(
  store: HubStore,
  order: StartupPurchaseRecord
): string | null {
  if (order.buyerChatId && /^-?\d+$/.test(order.buyerChatId.trim())) {
    return order.buyerChatId.trim();
  }
  const raw = (order.buyerTelegram || '').trim();
  if (/^-?\d+$/.test(raw)) {
    return raw;
  }
  const cleanUser = raw.replace(/^@/, '').toLowerCase();
  if (!cleanUser) return null;
  const subs = Array.isArray(store.telegramSubscribers) ? store.telegramSubscribers : [];
  const match = subs.find((s) => s.username && s.username.toLowerCase() === cleanUser);
  return match ? match.chatId : null;
}

function resolveOwnerTelegramChatId(store: HubStore): string | null {
  const explicit = (store.settings.ownerChatId || process.env.OWNER_CHAT_ID || '').trim();
  if (/^-?\d+$/.test(explicit)) return explicit;
  const ownerUser = (store.settings.ownerHandle || '@DEVELOPERxEra')
    .replace(/^@/, '')
    .trim()
    .toLowerCase();
  if (!ownerUser) return null;
  const subs = Array.isArray(store.telegramSubscribers) ? store.telegramSubscribers : [];
  const match = subs.find((s) => s.username && s.username.toLowerCase() === ownerUser);
  return match ? match.chatId : null;
}

async function notifyOwnerPendingPaymentInTelegram(
  store: HubStore,
  order: StartupPurchaseRecord
): Promise<{ sent: boolean; error?: string }> {
  const token = (
    store.settings.telegramBotToken ||
    process.env.TELEGRAM_BOT_TOKEN ||
    ''
  ).trim();
  const ownerChatId = resolveOwnerTelegramChatId(store);
  if (!token || !token.includes(':') || !ownerChatId) {
    return {
      sent: false,
      error: !ownerChatId
        ? 'Owner Chat ID link nahi hai (Bot par /start bhejein ya Admin me Owner Chat ID daalein)'
        : 'Bot Token missing',
    };
  }

  const buyerChat = resolveBuyerTelegramChatId(store, order) || 'Not started bot yet';
  const alertText = [
    `🔔 NEW ₹${order.amountInr} PAYMENT APPROVAL REQUEST`,
    `Order: ${order.orderId}`,
    `ItemID: ${order.itemId || 'bundle:all-in-one'}`,
    `Buyer: ${order.buyerName}`,
    `Gmail: ${order.buyerGmail}`,
    `BuyerTG: ${order.buyerTelegram}`,
    `BuyerChatID: ${buyerChat}`,
    `App: ${order.appFocus}`,
    `UTR: ${order.utr}`,
    `Amount: ₹${order.amountInr}`,
    `Time: ${order.createdAt}`,
    ``,
    `Check FamPay / UPI app aur payment confirm ho to neeche Approve dabayein:`,
  ].join('\n');

  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: ownerChatId,
        text: alertText,
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: '✅ Approve & Send Full Kit',
                callback_data: `approve:${order.orderId}`,
              },
              {
                text: '❌ Reject / Fake UTR',
                callback_data: `revoke:${order.orderId}`,
              },
            ],
          ],
        },
      }),
    });
    const d = (await r.json()) as { ok?: boolean; description?: string };
    return { sent: Boolean(d.ok), error: d.description };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : 'Telegram request failed',
    };
  }
}

async function registerTelegramWebhookForToken(
  token: string,
  reqHostHeader?: string,
  forwardedProto?: string,
  meta?: { botUsername?: string; ownerChatId?: string }
): Promise<{ ok: boolean; webhookUrl?: string; error?: string }> {
  if (!token || !token.includes(':')) {
    return { ok: false, error: 'Missing valid bot token' };
  }
  const host = (reqHostHeader || '').split(',')[0].trim();
  if (!host || host.includes('localhost') || host.includes('127.0.0.1')) {
    return {
      ok: false,
      error: 'Deploy to HTTPS live URL (blackxera-startup.vercel.app) to register webhook.',
    };
  }
  const proto = (forwardedProto || 'https').split(',')[0].trim() || 'https';
  const encCfg = encryptWebhookCfg({
    t: token.trim(),
    u: meta?.botUsername?.replace(/^@/, '').trim() || undefined,
    o: meta?.ownerChatId?.trim() || undefined,
  });
  const baseUrl = `${proto}://${host}/api/telegram/bot-webhook`;
  const webhookUrl =
    baseUrl.length + encCfg.length + 5 <= 250 ? `${baseUrl}?cfg=${encCfg}` : baseUrl;

  try {
    const whRes = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: webhookUrl,
        allowed_updates: ['message', 'channel_post', 'callback_query', 'my_chat_member'],
        drop_pending_updates: false,
      }),
    });
    const whData = (await whRes.json()) as { ok?: boolean; description?: string };
    if (!whData.ok) {
      return { ok: false, webhookUrl, error: whData.description || 'setWebhook rejected' };
    }
    return { ok: true, webhookUrl: baseUrl };
  } catch (err) {
    return {
      ok: false,
      webhookUrl: baseUrl,
      error: err instanceof Error ? err.message : 'Telegram setWebhook failed',
    };
  }
}

async function dispatchTelegramForVerifiedOrder(
  store: HubStore,
  order: StartupPurchaseRecord,
  botOverrides?: {
    botToken?: string;
    botUsername?: string;
    vaultChatId?: string;
    messageIds?: string;
  }
): Promise<{ deliveredDirect: boolean; claimDeepLink: string; chatId?: string }> {
  const cleanToken = (
    botOverrides?.botToken ||
    store.settings.telegramBotToken ||
    process.env.TELEGRAM_BOT_TOKEN ||
    ''
  ).trim();
  const cleanBotUser = (
    botOverrides?.botUsername ||
    store.settings.telegramBotUsername ||
    process.env.TELEGRAM_BOT_USERNAME ||
    ''
  )
    .replace(/^@/, '')
    .trim();
  const cleanVault = (
    botOverrides?.vaultChatId ||
    store.settings.telegramVaultChatId ||
    process.env.TELEGRAM_VAULT_CHAT_ID ||
    '-100'
  ).trim();
  const rawMsgIds =
    botOverrides?.messageIds ||
    store.settings.telegramDefaultMsgIds ||
    process.env.TELEGRAM_DEFAULT_MSG_IDS ||
    '2,3,4';
  const parsedIds = rawMsgIds
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^\d+$/.test(s));

  const claimDeepLink = cleanBotUser
    ? `https://t.me/${cleanBotUser}?start=${encodeURIComponent(order.orderId)}`
    : order.claimDeepLink || '';

  const fullKitText = buildDeliveredTextForOrder(store, order);
  const itemSpec = getBackendCatalogItem(order.itemId);
  const isFullBundle = !order.itemId || itemSpec.id === 'bundle:all-in-one';

  const pendingList = Array.isArray(store.pendingDeliveries) ? store.pendingDeliveries : [];
  const queueEntry: PendingTelegramDelivery = {
    orderId: order.orderId,
    productTitle: `${store.settings.brandName} · ${order.appFocus}`,
    buyerTarget: order.buyerTelegram,
    vaultChatId: cleanVault,
    messageIds: parsedIds,
    credentialText: fullKitText,
    status: 'pending',
    createdAt: Date.now(),
  };

  let deliveredDirect = false;
  const resolvedChatId = resolveBuyerTelegramChatId(store, order);

  if (cleanToken && cleanToken.includes(':') && resolvedChatId) {
    order.buyerChatId = resolvedChatId;
    const sentText = await sendTelegramLongText(cleanToken, resolvedChatId, fullKitText);
    if (sentText) {
      deliveredDirect = true;
      if (isFullBundle) {
        await sendTelegramBotScriptFiles(cleanToken, resolvedChatId);
        for (const ws of BACKEND_STORE_CATALOG.filter((x) => x.category === 'website' && x.websiteFilename && x.websiteContent)) {
          await sendWebsiteTemplateFile(
            cleanToken,
            resolvedChatId,
            ws.websiteFilename!,
            ws.websiteContent!,
            `🌐 ${ws.title}`
          );
        }
        await sendUnlockedKitAndBotMenu(cleanToken, resolvedChatId);
      } else if (typeof itemSpec.botIndex === 'number') {
        const script = BLACKXERA_DELIVERABLE_PY_SCRIPTS[itemSpec.botIndex];
        await sendSingleBotScriptFile(cleanToken, resolvedChatId, script);
        const sig = signChatAccess(resolvedChatId);
        await sendTelegramMessageWithMarkup(
          cleanToken,
          resolvedChatId,
          `✅ ${itemSpec.title} unlocked & delivered!`,
          [
            [{ text: `📥 Re-Download ${script.shortLabel}`, callback_data: `dlpy:${itemSpec.botIndex}:${sig}` }],
            [{ text: '📖 How To Run on Phone/PC', callback_data: 'bot_howto' }],
          ]
        );
      } else if (itemSpec.websiteFilename && itemSpec.websiteContent) {
        await sendWebsiteTemplateFile(
          cleanToken,
          resolvedChatId,
          itemSpec.websiteFilename,
          itemSpec.websiteContent,
          `🌐 ${itemSpec.title}`
        );
      }

      if (isFullBundle) {
        if (cleanVault && cleanVault !== '-100') {
          for (const msgId of parsedIds) {
            await fetch(`https://api.telegram.org/bot${cleanToken}/copyMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: resolvedChatId,
                from_chat_id: cleanVault,
                message_id: Number(msgId),
              }),
            }).catch(() => undefined);
          }
        }
        const directVaultItems = Array.isArray(store.telegramVaultItems)
          ? store.telegramVaultItems
          : [];
        for (const item of directVaultItems) {
          await fetch(`https://api.telegram.org/bot${cleanToken}/copyMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: resolvedChatId,
              from_chat_id: item.chatId,
              message_id: item.messageId,
            }),
          }).catch(() => undefined);
        }
      }
    }
  }

  queueEntry.status = deliveredDirect ? 'sent' : 'pending';
  store.pendingDeliveries = [
    queueEntry,
    ...pendingList.filter((d) => d.orderId !== order.orderId),
  ].slice(0, 100);

  return { deliveredDirect, claimDeepLink, chatId: resolvedChatId || undefined };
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

      const store = readStore();
      store.settings.telegramBotToken = token;
      if (meData.result.username) store.settings.telegramBotUsername = meData.result.username;
      if (cleanVault) store.settings.telegramVaultChatId = cleanVault;

      const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '');
      const protoHeader = String(req.headers['x-forwarded-proto'] || 'https');
      const wh = await registerTelegramWebhookForToken(token, hostHeader, protoHeader, {
        botUsername: store.settings.telegramBotUsername,
        ownerChatId: store.settings.ownerChatId,
      });

      if (wh.ok && wh.webhookUrl) store.settings.telegramBotWebhookUrl = wh.webhookUrl;
      writeStore(store);

      res.json({
        ok: true,
        botUsername: meData.result.username || '',
        botName: meData.result.first_name || '',
        vaultInfo,
        vaultError,
        webhookConnected: wh.ok,
        webhookUrl: wh.webhookUrl,
        webhookError: wh.error,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Telegram API unreachable',
      });
    }
  });

  // Website-hosted Telegram Bot Webhook (no Termux/Python hosting required)
  app.post('/api/telegram/bot-webhook', async (req, res) => {
    const update = (req.body || {}) as {
      message?: {
        message_id: number;
        text?: string;
        caption?: string;
        chat: { id: number; type?: string; username?: string };
        from?: { id: number; username?: string; first_name?: string };
        document?: { file_name?: string };
        video?: unknown;
        photo?: unknown;
        audio?: unknown;
      };
      channel_post?: {
        message_id: number;
        chat: { id: number; title?: string; username?: string };
        caption?: string;
        text?: string;
      };
      my_chat_member?: {
        chat: { id: number; title?: string; username?: string; type?: string };
        new_chat_member?: { status?: string };
      };
      callback_query?: {
        id: string;
        data?: string;
        from: { id: number; username?: string; first_name?: string };
        message?: {
          message_id: number;
          chat: { id: number };
          text?: string;
        };
      };
    };

    const store = readStore();
    const cfgParam = typeof req.query.cfg === 'string' ? req.query.cfg : '';
    const decryptedCfg = decryptWebhookCfg(cfgParam);
    if (decryptedCfg) {
      if (!store.settings.telegramBotToken) store.settings.telegramBotToken = decryptedCfg.t;
      if (decryptedCfg.u && !store.settings.telegramBotUsername) {
        store.settings.telegramBotUsername = decryptedCfg.u;
      }
      if (decryptedCfg.o && !store.settings.ownerChatId) {
        store.settings.ownerChatId = decryptedCfg.o;
      }
    }

    const token = (
      store.settings.telegramBotToken ||
      process.env.TELEGRAM_BOT_TOKEN ||
      ''
    ).trim();

    if (!token || !token.includes(':')) {
      res.json({ ok: true });
      return;
    }

    const ownerUserClean = (store.settings.ownerHandle || '@DEVELOPERxEra')
      .replace(/^@/, '')
      .trim()
      .toLowerCase();
    const storedOwnerChatId = (store.settings.ownerChatId || process.env.OWNER_CHAT_ID || '').trim();

    const isOwnerTelegramUser = (senderChatId: string, senderUsername?: string): boolean => {
      const cleanU = (senderUsername || '').replace(/^@/, '').trim().toLowerCase();
      if (storedOwnerChatId && senderChatId === storedOwnerChatId) return true;
      if (ownerUserClean && cleanU && cleanU === ownerUserClean) return true;
      return false;
    };

    // 0) Auto-detect whenever Bot is added as Admin/Member to any Owner Channel
    if (update.my_chat_member?.chat) {
      const ch = update.my_chat_member.chat;
      const status = (update.my_chat_member.new_chat_member?.status || '').toLowerCase();
      if (ch.type === 'channel' || ch.type === 'supergroup') {
        const chId = String(ch.id);
        upsertKnownChannel(store, {
          chatId: chId,
          title: ch.title || ch.username || chId,
          username: ch.username ? `@${ch.username.replace(/^@/, '')}` : undefined,
          status: status || 'member',
          updatedAt: Date.now(),
        });
        writeStore(store);
        const oChat = resolveOwnerTelegramChatId(store);
        if (oChat && (status === 'administrator' || status === 'member')) {
          await sendTelegramLongText(
            token,
            oChat,
            `Channel Auto-Connected: "${ch.title || chId}" (${ch.username ? '@' + ch.username : chId})\nStatus: ${status}\n\nAb Admin Panel -> Post to Channels ya /postchannels se is channel me 1-click website post hogi.`
          );
        }
      }
      res.json({ ok: true });
      return;
    }

    // 1) Interactive Callback Queries (Owner Approvals/Tools + Buyer Storefront/Buy/Download)
    if (update.callback_query) {
      const cq = update.callback_query;
      const cqChatId = String(cq.message?.chat.id || cq.from.id);
      const cqUser = (cq.from.username || '').trim();
      const cqUserLower = cqUser.toLowerCase();
      const cqFirst = (cq.from.first_name || '').trim();
      const dataStr = (cq.data || '').trim();
      const isOwnerCaller = isOwnerTelegramUser(cqChatId, cqUser);

      const answerCq = async (toast: string, showAlert = false) => {
        await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            callback_query_id: cq.id,
            text: toast,
            show_alert: showAlert,
          }),
        }).catch(() => undefined);
      };

      const isOwnerRestrictedAction =
        dataStr.startsWith('approve:') ||
        dataStr.startsWith('revoke:') ||
        dataStr.startsWith('approverch:') ||
        dataStr.startsWith('revokerch:') ||
        dataStr.startsWith('owner_') ||
        dataStr.startsWith('adm:');

      if (isOwnerRestrictedAction && !isOwnerCaller) {
        await answerCq('⛔ Access Denied: Sirf Bot Owner hi Admin Panel & approvals access kar sakta hai.', true);
        res.json({ ok: true });
        return;
      }

      if (isOwnerCaller) {
        store.settings.ownerChatId = cqChatId;
        if (decryptedCfg && decryptedCfg.o !== cqChatId) {
          const h = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
          const p = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
          if (h && !h.includes('localhost') && !h.includes('127.0.0.1')) {
            await registerTelegramWebhookForToken(token, h, p, {
              botUsername: store.settings.telegramBotUsername || 'BlackXeraDeliveryBot',
              ownerChatId: cqChatId,
            }).catch(() => undefined);
          }
        }
      }

      // Buyer Menu & Catalog Actions
      if (dataStr === 'buyer_menu') {
        await answerCq('Store Menu');
        writeStore(store);
        await sendBuyerStoreMenu(token, store, cqChatId, undefined, {
          isOwner: isOwnerCaller,
          firstName: cqFirst,
          username: cqUser,
        });
        res.json({ ok: true });
        return;
      }

      if (dataStr === 'bot_recharge') {
        await answerCq('Select Recharge Amount (Min ₹200)');
        const snap = buildBotUserSnapshot(store, cqChatId, { firstName: cqFirst, username: cqUser });
        await sendTelegramMessageWithMarkup(
          token,
          cqChatId,
          [
            `💳 WALLET RECHARGE — BLACKXERA HUB`,
            `Current Wallet Balance: ₹${snap.balanceInr}`,
            `Minimum Deposit: ₹200`,
            ``,
            `Neeche se amount chunein ya custom amount ke liye "/recharge 350" bhejein:`,
          ].join('\n'),
          [
            [
              { text: '➕ ₹200', callback_data: 'rchamt:200' },
              { text: '➕ ₹500', callback_data: 'rchamt:500' },
            ],
            [
              { text: '➕ ₹1,000', callback_data: 'rchamt:1000' },
              { text: '➕ ₹2,000', callback_data: 'rchamt:2000' },
            ],
            [{ text: '⬅️ Back to Menu', callback_data: 'buyer_menu' }],
          ]
        );
        writeStore(store);
        res.json({ ok: true });
        return;
      }

      if (dataStr.startsWith('rchamt:')) {
        const amt = Math.max(200, Math.round(Number(dataStr.slice('rchamt:'.length)) || 200));
        await answerCq(`Generating ₹${amt} Recharge QR...`);
        await sendUpiQrRechargeInBot(token, store, cqChatId, amt, {
          firstName: cqFirst,
          username: cqUser,
        });
        writeStore(store);
        res.json({ ok: true });
        return;
      }

      if (dataStr === 'bot_profile') {
        const snap = buildBotUserSnapshot(store, cqChatId, { firstName: cqFirst, username: cqUser });
        await answerCq(`Balance: ₹${snap.balanceInr}`);
        await sendTelegramMessageWithMarkup(
          token,
          cqChatId,
          [
            `👤 BLACKXERA ACCOUNT PROFILE`,
            ``,
            `• Name: ${snap.displayName}`,
            `• Telegram ID: ${cqChatId}`,
            `• Linked Gmail: ${snap.userAcc?.gmail || 'Not linked yet (Website par same TG se Login karein)'}`,
            `• Wallet Balance: ₹${snap.balanceInr}`,
            `• Unlocked Items: ${snap.unlockedCount}`,
          ].join('\n'),
          [
            [{ text: '💳 Recharge Wallet (Min ₹200)', callback_data: 'bot_recharge' }],
            [{ text: '⬅️ Back to Menu', callback_data: 'buyer_menu' }],
          ]
        );
        res.json({ ok: true });
        return;
      }

      if (dataStr.startsWith('walletbuy:')) {
        const targetId = dataStr.slice('walletbuy:'.length);
        const itemObj = getBackendCatalogItem(targetId);
        const price = getLiveCatalogItemPrice(store, itemObj.id);
        const snap = buildBotUserSnapshot(store, cqChatId, { firstName: cqFirst, username: cqUser });
        if (snap.balanceInr < price) {
          await answerCq(`Balance kam hai (₹${snap.balanceInr} / ₹${price}). Pehle recharge karein!`, true);
          res.json({ ok: true });
          return;
        }
        const newBal = adjustUserWalletBalance(
          store,
          { gmail: snap.userAcc?.gmail, chatId: cqChatId, telegram: cqUser },
          -price
        );
        const orderId = `WAL-${Math.floor(10000 + Math.random() * 89999)}`;
        const nowLabel = new Date().toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        });
        const newOrder: StartupPurchaseRecord = {
          orderId,
          buyerName: snap.displayName,
          buyerGmail:
            snap.userAcc?.gmail ||
            `${(cqUserLower || `tg${cqChatId}`).replace(/[^a-z0-9._+-]/g, '')}@gmail.com`,
          buyerTelegram: cqUser ? `@${cqUser}` : cqChatId,
          buyerChatId: cqChatId,
          itemId: itemObj.id,
          itemCategory: itemObj.category,
          appFocus: itemObj.title,
          utr: `WALLET-${Date.now().toString().slice(-6)}`,
          amountInr: price,
          status: 'verified',
          verifiedBy: 'admin',
          verificationNote: `Instant purchase from BlackXera Wallet (Remaining balance ₹${newBal}).`,
          deliveredDirect: false,
          createdAt: nowLabel,
          timestamp: Date.now(),
        };
        const delivery = await dispatchTelegramForVerifiedOrder(store, newOrder);
        newOrder.deliveredDirect = delivery.deliveredDirect;
        newOrder.claimDeepLink = delivery.claimDeepLink;
        const existingOrders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
        store.startupOrders = [newOrder, ...existingOrders];
        if (store.pendingBotSelections?.[cqChatId]) delete store.pendingBotSelections[cqChatId];
        writeStore(store);
        await answerCq(`Purchased! Remaining Balance: ₹${newBal}`);
        await sendTelegramLongText(
          token,
          cqChatId,
          `✅ Wallet Purchase Confirmed! (${orderId})\nItem: ${itemObj.title}\nPaid: ₹${price} | Remaining Balance: ₹${newBal}`
        );
        res.json({ ok: true });
        return;
      }

      if (dataStr === 'bot_buy') {
        await answerCq('Payment QR Generating...');
        writeStore(store);
        await sendUpiQrCheckoutInBot(token, store, cqChatId, getBackendCatalogItem('bundle:all-in-one'));
        res.json({ ok: true });
        return;
      }

      if (dataStr.startsWith('cat:')) {
        const cat = dataStr.slice('cat:'.length) as 'bot' | 'panel' | 'website';
        const items = BACKEND_STORE_CATALOG.filter((x) => x.category === cat);
        if (items.length > 0) {
          await answerCq(`Showing ${cat.toUpperCase()} store`);
          const heading =
            cat === 'bot'
              ? '🤖 BLACKX ERA — INDIVIDUAL PYTHON BOTS (.py Files)\nHar bot ko alag-alag buy karein ya Full Bundle lein:'
              : cat === 'panel'
              ? '🔥 VERIFIED CHEAP PANELS (Lolzteam / LZT / HStock / DarkStore / SMM / OTP)\nKisi bhi panel ka direct link + setup guide alag-alag unlock karein:'
              : '🌐 READY-TO-DEPLOY WEBSITES (HTML + Full Storefront)\nKisi bhi website template/pack ko alag-alag buy karein:';
          const lines = items
            .map((it, idx) => `${idx + 1}. ${it.title} — ₹${getLiveCatalogItemPrice(store, it.id)}`)
            .join('\n');
          const rows = items.map((it) => [
            {
              text: `💳 Buy ${it.shortLabel} (₹${getLiveCatalogItemPrice(store, it.id)})`,
              callback_data: `buyitem:${it.id}`,
            },
          ]);
          const bundlePrice = getLiveCatalogItemPrice(store, 'bundle:all-in-one');
          rows.push([{ text: `💎 Buy Full All-In-One Pack (₹${bundlePrice})`, callback_data: 'buyitem:bundle:all-in-one' }]);
          rows.push([{ text: '⬅️ Back to Menu', callback_data: 'buyer_menu' }]);
          writeStore(store);
          await sendTelegramMessageWithMarkup(token, cqChatId, `${heading}\n\n${lines}`, rows);
          res.json({ ok: true });
          return;
        }
      }

      if (dataStr.startsWith('buyitem:')) {
        const targetId = dataStr.slice('buyitem:'.length);
        const itemObj = getBackendCatalogItem(targetId);
        await answerCq(`Loading checkout for ₹${getLiveCatalogItemPrice(store, itemObj.id)}...`);
        await sendUpiQrCheckoutInBot(token, store, cqChatId, itemObj);
        writeStore(store);
        res.json({ ok: true });
        return;
      }

      if (dataStr === 'bot_list') {
        await answerCq('All 6 BlackX Era Bots');
        const price = getLiveCatalogItemPrice(store, 'bundle:all-in-one');
        const lines = BLACKXERA_DELIVERABLE_PY_SCRIPTS.map(
          (b, i) =>
            `${i + 1}. ${b.title}\n   File: ${b.filename}\n   Install: ${b.requirements}\n   Use: ${b.summary}`
        ).join('\n\n');
        await sendTelegramMessageWithMarkup(
          token,
          cqChatId,
          `🤖 BLACKX ERA — ALL 6 READY PYTHON BOTS (.py Files)\n\n${lines}\n\nAlag-alag buy karne ke liye Buy Bot Codes dabayein!`,
          [
            [{ text: '🛒 Buy Bots Individually', callback_data: 'cat:bot' }],
            [{ text: `💎 Buy Full Pack + All 6 Bots (₹${price})`, callback_data: 'buyitem:bundle:all-in-one' }],
            [{ text: '⬅️ Back to Menu', callback_data: 'buyer_menu' }],
          ]
        );
        res.json({ ok: true });
        return;
      }

      if (dataStr === 'bot_panels') {
        await answerCq('Panels Overview');
        const price = getLiveCatalogItemPrice(store, 'bundle:all-in-one');
        await sendTelegramMessageWithMarkup(
          token,
          cqChatId,
          [
            `🔥 PRIVATE VERIFIED PANELS (Unlocked After Verification):`,
            ``,
            `1) Lolzteam / LZT Style Account Panels (Kam Deposit $1–$5 Crypto):`,
            `- LZT.Market, HStock.org, DarkStore.su — TData & Session+JSON`,
            ``,
            `2) Wholesale Non-Drop SMM Panels (₹15–₹45 per 1K):`,
            `- JustAnotherPanel + Peakerr (30D/60D Non-Drop Refill + Drip-Feed)`,
            ``,
            `3) All-App OTP Verification Panels (₹8–₹35/OTP):`,
            `- DragonSIM + 5SIM + SMS-Activate (WA/TG/IG/Gmail)`,
          ].join('\n'),
          [
            [{ text: '🛒 Buy Panels Individually', callback_data: 'cat:panel' }],
            [{ text: `💎 Unlock All Panels + 6 Bots (₹${price})`, callback_data: 'buyitem:bundle:all-in-one' }],
            [{ text: '⬅️ Back to Menu', callback_data: 'buyer_menu' }],
          ]
        );
        res.json({ ok: true });
        return;
      }

      if (dataStr === 'bot_howto') {
        await answerCq('How To Run & Use Bots');
        await sendTelegramMessageWithMarkup(
          token,
          cqChatId,
          [
            `📖 HOW TO USE BLACKX ERA BOTS & RECHARGE WALLET:`,
            ``,
            `Step 1: Wallet Recharge dabayein (Min ₹200) -> UPI par pay karke 12-digit UTR bhejein.`,
            `Step 2: Approve hote hi Balance wallet me add hoga — 1 click me koi bhi Bot/Panel/Website unlock karein.`,
            `Step 3: Telegram par @BotFather se bot token lein aur /myid se apna ID copy karein.`,
            `Step 4: Phone (Termux) ya PC/VPS par run karein:`,
            `  pkg install python -y`,
            `  pip install pyTelegramBotAPI requests telethon`,
            `  python blackxera_tg_account_selling_bot.py`,
          ].join('\n'),
          [[{ text: '⬅️ Back to Menu', callback_data: 'buyer_menu' }]]
        );
        res.json({ ok: true });
        return;
      }

      if (dataStr === 'bot_myorders') {
        const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
        const verifiedOrder = orders.find((o) => {
          const tg = (o.buyerTelegram || '').trim().toLowerCase().replace(/^@/, '');
          return (
            o.status === 'verified' &&
            (o.buyerChatId === cqChatId || tg === cqChatId || (cqUserLower && tg === cqUserLower))
          );
        });
        if (verifiedOrder || isOwnerCaller) {
          await answerCq('Sending Your Verified Files & Links...');
          const targetOrder: StartupPurchaseRecord = verifiedOrder || {
            orderId: 'OWNER-KIT',
            buyerName: cqFirst || 'Owner Admin',
            buyerGmail: 'bajranggodara930@gmail.com',
            buyerTelegram: cqUser ? `@${cqUser}` : cqChatId,
            buyerChatId: cqChatId,
            appFocus: 'Complete Kit + 6 BlackX Era Bots',
            utr: 'OWNER-VERIFIED',
            amountInr: getLiveCatalogItemPrice(store, 'bundle:all-in-one'),
            status: 'verified',
            verifiedBy: 'admin',
            deliveredDirect: true,
            createdAt: new Date().toLocaleString('en-IN'),
            timestamp: Date.now(),
          };
          targetOrder.buyerChatId = cqChatId;
          await dispatchTelegramForVerifiedOrder(store, targetOrder);
          writeStore(store);
          res.json({ ok: true });
          return;
        }
        const pendingOrder = orders.find((o) => {
          const tg = (o.buyerTelegram || '').trim().toLowerCase().replace(/^@/, '');
          return (
            o.status === 'pending' &&
            (o.buyerChatId === cqChatId || tg === cqChatId || (cqUserLower && tg === cqUserLower))
          );
        });
        if (pendingOrder) {
          await answerCq(`Order ${pendingOrder.orderId} Pending Approval`, true);
          await sendTelegramMessageWithMarkup(
            token,
            cqChatId,
            `⏳ Order ${pendingOrder.orderId} (UTR ${pendingOrder.utr}) abhi Owner approval me hai. Approve hote hi files + panel links yahin bhej diye jayenge!`,
            [[{ text: '⬅️ Back to Menu', callback_data: 'buyer_menu' }]]
          );
          res.json({ ok: true });
          return;
        }
        await answerCq('No verified order found yet.');
        await sendBuyerStoreMenu(token, store, cqChatId, undefined, {
          isOwner: isOwnerCaller,
          firstName: cqFirst,
          username: cqUser,
        });
        res.json({ ok: true });
        return;
      }

      if (dataStr.startsWith('dlpy:')) {
        const rest = dataStr.slice('dlpy:'.length);
        const [which, sig] = rest.split(':');
        const hasValidSig = Boolean(sig && sig === signChatAccess(cqChatId));
        const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
        const hasVerified =
          isOwnerCaller ||
          hasValidSig ||
          orders.some((o) => {
            const tg = (o.buyerTelegram || '').trim().toLowerCase().replace(/^@/, '');
            return (
              o.status === 'verified' &&
              (o.buyerChatId === cqChatId || tg === cqChatId || (cqUserLower && tg === cqUserLower))
            );
          });
        if (!hasVerified) {
          const minPrice = getLiveCatalogItemPrice(store, 'bundle:all-in-one');
          await answerCq(`Pehle Pack (₹${minPrice}) ya Bot buy & approve karwayein!`, true);
          res.json({ ok: true });
          return;
        }
        if (which === 'all') {
          await answerCq('Sending all 6 .py files...');
          await sendTelegramBotScriptFiles(token, cqChatId);
        } else {
          const idx = Number(which);
          const scriptItem = BLACKXERA_DELIVERABLE_PY_SCRIPTS[idx];
          if (scriptItem) {
            await answerCq(`Sending ${scriptItem.filename}...`);
            await sendSingleBotScriptFile(token, cqChatId, scriptItem);
          } else {
            await answerCq('File not found.');
          }
        }
        res.json({ ok: true });
        return;
      }

      // Strictly Owner-Only Admin Panel Callbacks inside Bot
      if (dataStr === 'adm:menu') {
        await answerCq('Owner Admin Panel');
        writeStore(store);
        await sendOwnerCommandMenu(token, store, cqChatId);
        res.json({ ok: true });
        return;
      }

      if (dataStr === 'adm:prices') {
        await answerCq('Live Catalog Prices');
        const summary = BACKEND_STORE_CATALOG.map(
          (x) => `• ${x.id} -> ₹${getLiveCatalogItemPrice(store, x.id)}`
        ).join('\n');
        await sendTelegramLongText(
          token,
          cqChatId,
          `💰 LIVE CATALOG PRICES (Minimum ₹200 enforced):\n\n${summary}\n\nPrice badalne ke liye bhejein:\n/setprice <itemId> <priceInr>\nExample: /setprice bot:blackxera-tg-account-seller 399`
        );
        res.json({ ok: true });
        return;
      }

      if (dataStr === 'owner_send_codes' || dataStr === 'adm:sendcodes') {
        await answerCq('Sending Full Kit + All 6 .py files...');
        const ownerSample: StartupPurchaseRecord = {
          orderId: 'OWNER-KIT',
          buyerName: cqFirst || 'Owner Admin',
          buyerGmail: 'bajranggodara930@gmail.com',
          buyerTelegram: cqUser ? `@${cqUser}` : cqChatId,
          buyerChatId: cqChatId,
          appFocus: 'Complete Kit + 6 BlackX Era Bots',
          utr: 'OWNER-ACCESS',
          amountInr: getLiveCatalogItemPrice(store, 'bundle:all-in-one'),
          status: 'verified',
          verifiedBy: 'admin',
          deliveredDirect: true,
          createdAt: new Date().toLocaleString('en-IN'),
          timestamp: Date.now(),
        };
        await sendTelegramLongText(token, cqChatId, buildTelegramFullKitText(store, ownerSample));
        await sendTelegramBotScriptFiles(token, cqChatId);
        await sendUnlockedKitAndBotMenu(token, cqChatId);
        writeStore(store);
        res.json({ ok: true });
        return;
      }

      if (dataStr === 'owner_pending' || dataStr === 'adm:pending') {
        const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
        const pendingOrders = orders.filter((o) => o.status === 'pending').slice(0, 10);
        await answerCq(`${pendingOrders.length} pending orders`);
        if (pendingOrders.length === 0) {
          await sendTelegramLongText(token, cqChatId, 'Koi pending order approval nahi hai.');
        } else {
          for (const po of pendingOrders) {
            await notifyOwnerPendingPaymentInTelegram(store, po);
          }
        }
        writeStore(store);
        res.json({ ok: true });
        return;
      }

      if (dataStr === 'adm:recharges') {
        const recharges = Array.isArray(store.walletRecharges) ? store.walletRecharges : [];
        const pendingRecharges = recharges.filter((r) => r.status === 'pending').slice(0, 10);
        await answerCq(`${pendingRecharges.length} pending recharges`);
        if (pendingRecharges.length === 0) {
          await sendTelegramLongText(token, cqChatId, 'Koi pending recharge request nahi hai.');
        } else {
          for (const pr of pendingRecharges) {
            await notifyOwnerPendingRechargeInTelegram(store, pr);
          }
        }
        writeStore(store);
        res.json({ ok: true });
        return;
      }

      if (dataStr === 'owner_post_channels' || dataStr === 'adm:channels') {
        const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || 'blackxera-startup.vercel.app').split(',')[0].trim();
        const protoHeader = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
        const websiteUrl =
          hostHeader && !hostHeader.includes('localhost')
            ? `${protoHeader}://${hostHeader}`
            : 'https://blackxera-startup.vercel.app';
        await answerCq('Posting to channels...');
        const out = await broadcastWebsiteToChannels(store, { websiteUrl });
        writeStore(store);
        if (out.totalAttempted === 0) {
          await sendTelegramLongText(
            token,
            cqChatId,
            'Abhi koi channel connected nahi hai. Pehle Bot ko apne channels me Admin banayein ya /addchannel @channel1 bhejein.'
          );
        } else {
          const lines = out.results.map(
            (r) => `${r.ok ? '✅' : '❌'} ${r.channel}${r.error ? ` (${r.error})` : ''}`
          );
          await sendTelegramLongText(
            token,
            cqChatId,
            `Channel Broadcast Complete: ${out.sentCount}/${out.totalAttempted} sent.\n\n${lines.join('\n')}`
          );
        }
        res.json({ ok: true });
        return;
      }

      const [action, targetId] = dataStr.split(':');
      if ((action === 'approverch' || action === 'revokerch') && targetId) {
        const recharges = Array.isArray(store.walletRecharges) ? store.walletRecharges : [];
        let rchObj = recharges.find((r) => r.rechargeId === targetId);
        if (!rchObj && cq.message?.text) {
          const msgTxt = cq.message.text;
          const grab = (key: string) =>
            msgTxt.match(new RegExp(`^${key}:\\s*(.+)$`, 'mi'))?.[1]?.trim() || '';
          const parsedChatId = grab('BuyerChatID');
          rchObj = {
            rechargeId: targetId,
            buyerName: grab('Buyer') || 'Client',
            buyerGmail: grab('Gmail') === 'N/A' ? undefined : grab('Gmail'),
            buyerTelegram: grab('BuyerTG') || '',
            buyerChatId: /^-?\d+$/.test(parsedChatId) ? parsedChatId : undefined,
            amountInr: Math.max(200, Number(grab('Amount').replace(/[^\d.]/g, '')) || 200),
            utr: grab('UTR') || '',
            status: 'pending',
            verifiedBy: 'none',
            createdAt: grab('Time') || new Date().toLocaleString('en-IN'),
            timestamp: Date.now(),
          };
        }
        if (rchObj) {
          const nextStatus = action === 'approverch' ? 'verified' : 'revoked';
          const newBal = await applyRechargeStatus(store, rchObj, nextStatus, 'admin');
          store.walletRecharges = [
            rchObj,
            ...recharges.filter((r) => r.rechargeId !== rchObj!.rechargeId),
          ];
          writeStore(store);
          await answerCq(
            nextStatus === 'verified'
              ? `Approved! +₹${rchObj.amountInr} added (New Bal: ₹${newBal})`
              : 'Recharge rejected.'
          );
          if (cq.message?.message_id) {
            const statusLine =
              nextStatus === 'verified'
                ? `✅ RECHARGE APPROVED! +₹${rchObj.amountInr} added to ${rchObj.buyerTelegram || rchObj.buyerName} (New Bal: ₹${newBal})`
                : `❌ RECHARGE REJECTED (${rchObj.rechargeId})`;
            await fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: cqChatId,
                message_id: cq.message.message_id,
                text: `${cq.message.text || rchObj.rechargeId}\n\n${statusLine}`,
              }),
            }).catch(() => undefined);
          }
        }
        res.json({ ok: true });
        return;
      }

      if ((action === 'approve' || action === 'revoke') && targetId) {
        const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
        let orderObj = orders.find((o) => o.orderId === targetId);

        // Cold-container resilience: rebuild minimal order context from the Owner alert message if needed
        if (!orderObj && cq.message?.text) {
          const msgTxt = cq.message.text;
          const grab = (key: string) =>
            msgTxt.match(new RegExp(`^${key}:\\s*(.+)$`, 'mi'))?.[1]?.trim() || '';
          const parsedChatId = grab('BuyerChatID');
          const parsedItemId = grab('ItemID') || 'bundle:all-in-one';
          orderObj = {
            orderId: targetId,
            buyerName: grab('Buyer') || 'Client',
            buyerGmail: grab('Gmail') || 'buyer@gmail.com',
            buyerTelegram: grab('BuyerTG') || '',
            buyerChatId: /^-?\d+$/.test(parsedChatId) ? parsedChatId : undefined,
            itemId: parsedItemId,
            itemCategory: getBackendCatalogItem(parsedItemId).category,
            appFocus: grab('App') || getBackendCatalogItem(parsedItemId).title,
            utr: grab('UTR') || '',
            amountInr: Math.max(200, Number(grab('Amount').replace(/[^\d.]/g, '')) || 799),
            status: 'pending',
            verifiedBy: 'none',
            deliveredDirect: false,
            createdAt: grab('Time') || new Date().toLocaleString('en-IN'),
            timestamp: Date.now(),
          };
        }

        if (orderObj) {
          const nextStatus = action === 'approve' ? 'verified' : 'revoked';
          orderObj.status = nextStatus;
          orderObj.verifiedBy = nextStatus === 'verified' ? 'admin' : 'none';
          orderObj.verificationNote =
            nextStatus === 'verified'
              ? 'Payment verified & approved by Owner in Telegram Bot.'
              : 'Order rejected by Owner in Telegram Bot (payment not received).';

          let deliveryRes: { deliveredDirect: boolean; claimDeepLink: string; chatId?: string } = {
            deliveredDirect: false,
            claimDeepLink: orderObj.claimDeepLink || '',
          };

          if (nextStatus === 'verified') {
            deliveryRes = await dispatchTelegramForVerifiedOrder(store, orderObj);
            orderObj.deliveredDirect = deliveryRes.deliveredDirect;
            orderObj.claimDeepLink = deliveryRes.claimDeepLink;
            if (deliveryRes.chatId) orderObj.buyerChatId = deliveryRes.chatId;
          }

          store.startupOrders = [
            orderObj,
            ...orders.filter((o) => o.orderId !== orderObj!.orderId),
          ];
          writeStore(store);

          await answerCq(
            nextStatus === 'verified'
              ? deliveryRes.deliveredDirect
                ? 'Approved! Client ko full kit + 6 .py bots bhej diye gaye.'
                : 'Approved! Client /start dabate hi bot full kit + .py bots bhej dega.'
              : 'Order rejected.'
          );

          if (cq.message?.message_id) {
            const statusSummary =
              nextStatus === 'verified'
                ? deliveryRes.deliveredDirect
                  ? `✅ APPROVED & SENT TO CLIENT (${orderObj.buyerTelegram})!\nSaare panel links, basic guides aur 6 BlackX Era .py files client ke Bot DM me bhej diye gaye hain.`
                  : `✅ APPROVED (${orderObj.buyerTelegram})!\nClient ne abhi Bot start nahi kiya tha — website par kit unlock ho gayi hai aur client Bot par /start dabate hi sab turant chala jayega.`
                : `❌ REJECTED (${orderObj.orderId}) — Payment not confirmed.`;
            await fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: cqChatId,
                message_id: cq.message.message_id,
                text: `${cq.message.text || orderObj.orderId}\n\n${statusSummary}`,
              }),
            }).catch(() => undefined);
          }
        }
      }
      res.json({ ok: true });
      return;
    }

    // 2) Auto-capture any new post inside configured Vault Channel & track known channels
    if (update.channel_post) {
      const postChatId = String(update.channel_post.chat.id);
      upsertKnownChannel(store, {
        chatId: postChatId,
        title: update.channel_post.chat.title || update.channel_post.chat.username || postChatId,
        username: update.channel_post.chat.username
          ? `@${update.channel_post.chat.username.replace(/^@/, '')}`
          : undefined,
        status: 'administrator',
        updatedAt: Date.now(),
      });
      const configuredVault = (store.settings.telegramVaultChatId || '').trim();
      if (configuredVault && configuredVault !== '-100' && postChatId === configuredVault) {
        const items = Array.isArray(store.telegramVaultItems) ? store.telegramVaultItems : [];
        if (!items.some((it) => it.chatId === postChatId && it.messageId === update.channel_post!.message_id)) {
          store.telegramVaultItems = [
            ...items,
            {
              chatId: postChatId,
              messageId: update.channel_post.message_id,
              label: (update.channel_post.caption || update.channel_post.text || 'Vault Post').slice(0, 60),
              addedAt: Date.now(),
            },
          ].slice(-50);
        }
      }
      writeStore(store);
      res.json({ ok: true });
      return;
    }

    const msg = update.message;
    if (!msg || !msg.chat) {
      res.json({ ok: true });
      return;
    }

    const chatId = String(msg.chat.id);
    const username = (msg.from?.username || msg.chat.username || '').trim();
    const cleanUserLower = username.toLowerCase();
    const firstName = (msg.from?.first_name || '').trim();
    const text = (msg.text || '').trim();
    const lowerText = text.toLowerCase();

    // Save chatId <-> @username mapping for automatic direct delivery on approval
    const subs = Array.isArray(store.telegramSubscribers) ? store.telegramSubscribers : [];
    const nextSub: TelegramSubscriberRecord = {
      chatId,
      username: cleanUserLower,
      firstName,
      updatedAt: Date.now(),
    };
    store.telegramSubscribers = [
      nextSub,
      ...subs.filter((s) => s.chatId !== chatId),
    ].slice(0, 500);

    const isOwnerSender = isOwnerTelegramUser(chatId, username);

    // Owner controls & automatic Owner Chat ID capture + permanent webhook cfg sync
    if (isOwnerSender) {
      store.settings.ownerChatId = chatId;
      if (decryptedCfg && decryptedCfg.o !== chatId) {
        const h = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
        const p = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
        if (h && !h.includes('localhost') && !h.includes('127.0.0.1')) {
          await registerTelegramWebhookForToken(token, h, p, {
            botUsername: store.settings.telegramBotUsername || 'BlackXeraDeliveryBot',
            ownerChatId: chatId,
          }).catch(() => undefined);
        }
      }

      if (lowerText.startsWith('/clearvault')) {
        store.telegramVaultItems = [];
        writeStore(store);
        await sendTelegramLongText(
          token,
          chatId,
          'Bot Vault clear ho gaya hai. Ab jo files/messages aap is Bot ko forward/send karenge wo verified buyers ko auto-send hongi.'
        );
        res.json({ ok: true });
        return;
      }

      if (lowerText.startsWith('/addchannel')) {
        const argText = text.replace(/^\/addchannel\s*/i, '').trim();
        const incoming = parseChannelsList(argText);
        if (incoming.length === 0) {
          await sendTelegramLongText(
            token,
            chatId,
            'Usage: /addchannel @channel1 @channel2 -1001234567890\nNote: Bot ko un channels me Admin banayein taaki /postchannels se website 1 click me post ho sake.'
          );
          res.json({ ok: true });
          return;
        }
        const merged = Array.from(
          new Set([...parseChannelsList(store.settings.broadcastChannels || ''), ...incoming])
        );
        store.settings.broadcastChannels = merged.join('\n');
        writeStore(store);
        await sendTelegramLongText(
          token,
          chatId,
          `Channels Saved (${merged.length}):\n${merged.join('\n')}\n\nAb /postchannels bhejein ya Website Admin Panel -> Post to Channels dabayein!`
        );
        res.json({ ok: true });
        return;
      }

      if (lowerText.startsWith('/postchannels') || lowerText.startsWith('/postwebsite')) {
        const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || 'blackxera-startup.vercel.app').split(',')[0].trim();
        const protoHeader = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
        const defaultSiteUrl =
          hostHeader && !hostHeader.includes('localhost')
            ? `${protoHeader}://${hostHeader}`
            : 'https://blackxera-startup.vercel.app';
        const extraArg = text.replace(/^\/(?:postchannels|postwebsite)\s*/i, '').trim();
        const urlMatch = extraArg.match(/https?:\/\/\S+/i)?.[0];
        const websiteUrl = urlMatch || defaultSiteUrl;
        const customMessage = urlMatch ? extraArg.replace(urlMatch, '').trim() : extraArg;

        const out = await broadcastWebsiteToChannels(store, {
          websiteUrl,
          customMessage: customMessage || undefined,
        });
        writeStore(store);
        if (out.totalAttempted === 0) {
          await sendTelegramLongText(
            token,
            chatId,
            'Abhi koi channel connected nahi hai. Pehle Bot ko apne channels me Admin banayein ya /addchannel @channel1 @channel2 bhejein.'
          );
        } else {
          const lines = out.results.map(
            (r) => `${r.ok ? '✅' : '❌'} ${r.channel}${r.error ? ` (${r.error})` : ''}`
          );
          await sendTelegramLongText(
            token,
            chatId,
            `Channel Broadcast Complete: ${out.sentCount}/${out.totalAttempted} sent.\n\n${lines.join('\n')}`
          );
        }
        res.json({ ok: true });
        return;
      }

      if (
        lowerText.startsWith('/vault') ||
        lowerText.startsWith('/owner') ||
        lowerText.startsWith('/admin')
      ) {
        writeStore(store);
        await sendOwnerCommandMenu(token, store, chatId);
        res.json({ ok: true });
        return;
      }

      if (lowerText.startsWith('/bots') || lowerText.startsWith('/codes')) {
        const ownerSample: StartupPurchaseRecord = {
          orderId: 'OWNER-KIT',
          buyerName: firstName || 'Owner Admin',
          buyerGmail: 'bajranggodara930@gmail.com',
          buyerTelegram: username ? `@${username}` : chatId,
          buyerChatId: chatId,
          appFocus: 'Complete Kit + 6 BlackX Era Bots',
          utr: 'OWNER-ACCESS',
          amountInr: getLiveCatalogItemPrice(store, 'bundle:all-in-one'),
          status: 'verified',
          verifiedBy: 'admin',
          deliveredDirect: true,
          createdAt: new Date().toLocaleString('en-IN'),
          timestamp: Date.now(),
        };
        await sendTelegramLongText(token, chatId, buildTelegramFullKitText(store, ownerSample));
        await sendTelegramBotScriptFiles(token, chatId);
        await sendUnlockedKitAndBotMenu(token, chatId);
        writeStore(store);
        res.json({ ok: true });
        return;
      }

      if (lowerText.startsWith('/setprice')) {
        const parts = text.split(/\s+/);
        const itemId = parts[1]?.trim();
        const newPrice = Number(parts[2]);
        if (!itemId || !Number.isFinite(newPrice) || newPrice < 200) {
          const summary = BACKEND_STORE_CATALOG.map(
            (x) => `${x.id} -> ₹${getLiveCatalogItemPrice(store, x.id)}`
          ).join('\n');
          await sendTelegramLongText(
            token,
            chatId,
            `Minimum ₹200 required!\nUsage: /setprice <itemId> <priceInr>\nExample: /setprice bot:blackxera-tg-account-seller 349\n\nLive Catalog IDs:\n${summary}`
          );
          res.json({ ok: true });
          return;
        }
        const matchedItem = BACKEND_STORE_CATALOG.find((x) => x.id === itemId);
        if (!matchedItem) {
          await sendTelegramLongText(token, chatId, `Item ID "${itemId}" nahi mila. /setprice bhejkar exact ID dekhein.`);
          res.json({ ok: true });
          return;
        }
        const rounded = Math.max(200, Math.round(newPrice));
        if (matchedItem.id === 'bundle:all-in-one') {
          store.settings.startupPriceInr = rounded;
        } else {
          if (!store.settings.itemPrices) store.settings.itemPrices = {};
          store.settings.itemPrices[matchedItem.id] = rounded;
        }
        writeStore(store);
        await sendTelegramLongText(
          token,
          chatId,
          `✅ Price Updated!\n${matchedItem.title} (${matchedItem.id}) ka naya price ab ₹${rounded} hai.`
        );
        res.json({ ok: true });
        return;
      }

      if (lowerText.startsWith('/addbal')) {
        const parts = text.split(/\s+/);
        const targetRef = parts[1]?.trim();
        const amt = Math.round(Number(parts[2] || 0));
        if (!targetRef || !Number.isFinite(amt) || amt === 0) {
          await sendTelegramLongText(
            token,
            chatId,
            'Usage: /addbal <@username | chatId | buyer@gmail.com> <amountInr>\nExample: /addbal @clientuser 500'
          );
          res.json({ ok: true });
          return;
        }
        const isMail = targetRef.includes('@') && targetRef.toLowerCase().endsWith('.com');
        const targetChat = /^-?\d+$/.test(targetRef) ? targetRef : undefined;
        const newBal = adjustUserWalletBalance(
          store,
          {
            gmail: isMail ? targetRef.toLowerCase() : undefined,
            chatId: targetChat,
            telegram: !isMail && !targetChat ? targetRef : undefined,
          },
          amt
        );
        writeStore(store);
        await sendTelegramLongText(
          token,
          chatId,
          `✅ Wallet Updated for ${targetRef}!\nChange: ${amt >= 0 ? '+' : ''}₹${amt}\nNew Balance: ₹${newBal}`
        );
        res.json({ ok: true });
        return;
      }

      if (lowerText.startsWith('/addorder')) {
        const parts = text.split(/\s+/);
        const buyerTarget = parts[1]?.trim();
        const itemId = (parts[2] || 'bundle:all-in-one').trim();
        const itemObj = getBackendCatalogItem(itemId);
        const amt =
          parts[3] && Number(parts[3]) >= 200
            ? Math.round(Number(parts[3]))
            : getLiveCatalogItemPrice(store, itemObj.id);
        if (!buyerTarget) {
          await sendTelegramLongText(
            token,
            chatId,
            `Usage: /addorder <@tg_ya_gmail> [itemId] [amountInr]\nExample: /addorder @clientuser bundle:all-in-one 799`
          );
          res.json({ ok: true });
          return;
        }
        const isEmail = buyerTarget.includes('@') && buyerTarget.toLowerCase().endsWith('.com');
        const orderId = `ADM-${Math.floor(10000 + Math.random() * 89999)}`;
        const createdOrder: StartupPurchaseRecord = {
          orderId,
          buyerName: buyerTarget.replace(/^@/, ''),
          buyerGmail: isEmail
            ? buyerTarget.toLowerCase()
            : `${buyerTarget.replace(/^@/, '').toLowerCase()}@gmail.com`,
          buyerTelegram: isEmail ? '@direct_buyer' : buyerTarget.startsWith('@') || /^-?\d+$/.test(buyerTarget) ? buyerTarget : `@${buyerTarget}`,
          itemId: itemObj.id,
          itemCategory: itemObj.category,
          appFocus: itemObj.title,
          utr: `ADMIN-${Date.now().toString().slice(-6)}`,
          amountInr: amt,
          status: 'verified',
          verifiedBy: 'admin',
          verificationNote: 'Manually added & verified by Owner Admin in Telegram Bot.',
          deliveredDirect: false,
          createdAt: new Date().toLocaleString('en-IN'),
          timestamp: Date.now(),
        };
        const delivery = await dispatchTelegramForVerifiedOrder(store, createdOrder);
        createdOrder.deliveredDirect = delivery.deliveredDirect;
        createdOrder.claimDeepLink = delivery.claimDeepLink;
        if (delivery.chatId) createdOrder.buyerChatId = delivery.chatId;
        const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
        store.startupOrders = [createdOrder, ...orders];
        writeStore(store);
        await sendTelegramLongText(
          token,
          chatId,
          `✅ Order ${orderId} Added & Verified!\nBuyer: ${buyerTarget}\nItem: ${itemObj.title} (₹${amt})\nDelivery: ${delivery.deliveredDirect ? 'Sent directly to Buyer Bot DM!' : `Queued — Buyer link: ${delivery.claimDeepLink}`}`
        );
        res.json({ ok: true });
        return;
      }

      if (lowerText.startsWith('/pending')) {
        const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
        const pendingOrders = orders.filter((o) => o.status === 'pending').slice(0, 10);
        writeStore(store);
        if (pendingOrders.length === 0) {
          await sendTelegramLongText(token, chatId, 'Koi pending approval nahi hai.');
        } else {
          for (const po of pendingOrders) {
            await notifyOwnerPendingPaymentInTelegram(store, po);
          }
        }
        res.json({ ok: true });
        return;
      }

      if (lowerText.startsWith('/recharges')) {
        const recharges = Array.isArray(store.walletRecharges) ? store.walletRecharges : [];
        const pendingRecharges = recharges.filter((r) => r.status === 'pending').slice(0, 10);
        writeStore(store);
        if (pendingRecharges.length === 0) {
          await sendTelegramLongText(token, chatId, 'Koi pending wallet recharge nahi hai.');
        } else {
          for (const pr of pendingRecharges) {
            await notifyOwnerPendingRechargeInTelegram(store, pr);
          }
        }
        res.json({ ok: true });
        return;
      }

      if (
        !lowerText.startsWith('/start') &&
        !lowerText.startsWith('/myid') &&
        !lowerText.startsWith('/menu') &&
        !lowerText.startsWith('/buy') &&
        !lowerText.startsWith('/recharge') &&
        !lowerText.startsWith('/balance') &&
        !lowerText.startsWith('/panels') &&
        !lowerText.startsWith('/websites') &&
        !lowerText.startsWith('/howto') &&
        !lowerText.startsWith('/help')
      ) {
        const hasAttachment = Boolean(msg.document || msg.video || msg.photo || msg.audio);
        if (hasAttachment || (text && !text.startsWith('/'))) {
          const items = Array.isArray(store.telegramVaultItems) ? store.telegramVaultItems : [];
          const nextItem: TelegramVaultItemRecord = {
            chatId,
            messageId: msg.message_id,
            label: (msg.document?.file_name || msg.caption || text || 'Vault Item').slice(0, 60),
            addedAt: Date.now(),
          };
          store.telegramVaultItems = [...items, nextItem].slice(-50);
          writeStore(store);
          await sendTelegramLongText(
            token,
            chatId,
            `Added to Website Bot Vault! Total files/items saved: ${store.telegramVaultItems.length}.\nJaise hi aap kisi payment ko Approve karenge, website bot yeh sab + full panel links + 6 BlackX Era .py files turant client ko bhej dega.`
          );
          res.json({ ok: true });
          return;
        }
      }
    } else if (
      /^\/(admin|owner|pending|recharges|setprice|addorder|addbal|addchannel|postchannels|postwebsite|vault|clearvault)\b/i.test(
        lowerText
      )
    ) {
      await sendTelegramLongText(
        token,
        chatId,
        '⛔ Access Denied: Yeh Admin command sirf Bot Owner ke liye hai.'
      );
      res.json({ ok: true });
      return;
    }

    if (lowerText.startsWith('/myid')) {
      writeStore(store);
      await sendTelegramLongText(
        token,
        chatId,
        `Your Telegram Chat ID: ${chatId}\nUsername: ${username ? '@' + username : 'Not set'}`
      );
      res.json({ ok: true });
      return;
    }

    if (lowerText.startsWith('/balance')) {
      const snap = buildBotUserSnapshot(store, chatId, { firstName, username });
      writeStore(store);
      await sendTelegramMessageWithMarkup(
        token,
        chatId,
        `💰 BlackXera Wallet Balance: ₹${snap.balanceInr}\n🔓 Unlocked Items: ${snap.unlockedCount}\n\nMinimum Recharge: ₹200`,
        [
          [{ text: '💳 Recharge Wallet (Min ₹200)', callback_data: 'bot_recharge' }],
          [{ text: '⬅️ Store Menu', callback_data: 'buyer_menu' }],
        ]
      );
      res.json({ ok: true });
      return;
    }

    if (lowerText.startsWith('/recharge')) {
      const argAmt = Number(text.replace(/^\/recharge\s*/i, '').trim());
      if (Number.isFinite(argAmt) && argAmt >= 200) {
        await sendUpiQrRechargeInBot(token, store, chatId, Math.round(argAmt), {
          firstName,
          username,
        });
        writeStore(store);
        res.json({ ok: true });
        return;
      }
      const snap = buildBotUserSnapshot(store, chatId, { firstName, username });
      writeStore(store);
      await sendTelegramMessageWithMarkup(
        token,
        chatId,
        `💳 WALLET RECHARGE (Min ₹200)\nCurrent Balance: ₹${snap.balanceInr}\n\nAmount chunein ya "/recharge 500" bhejein:`,
        [
          [
            { text: '➕ ₹200', callback_data: 'rchamt:200' },
            { text: '➕ ₹500', callback_data: 'rchamt:500' },
          ],
          [
            { text: '➕ ₹1,000', callback_data: 'rchamt:1000' },
            { text: '➕ ₹2,000', callback_data: 'rchamt:2000' },
          ],
          [{ text: '⬅️ Back to Menu', callback_data: 'buyer_menu' }],
        ]
      );
      res.json({ ok: true });
      return;
    }

    // Direct in-Bot Buyer Commands (/buy, /bots, /panels, /menu, /howto, /orders)
    if (lowerText.startsWith('/buy')) {
      writeStore(store);
      await sendUpiQrCheckoutInBot(token, store, chatId);
      res.json({ ok: true });
      return;
    }

    if (lowerText.startsWith('/bots')) {
      const price = getLiveCatalogItemPrice(store, 'bundle:all-in-one');
      const lines = BLACKXERA_DELIVERABLE_PY_SCRIPTS.map(
        (b, i) => `${i + 1}. ${b.title} (${b.filename})\n   ${b.summary}`
      ).join('\n\n');
      writeStore(store);
      await sendTelegramMessageWithMarkup(
        token,
        chatId,
        `🤖 BLACKX ERA — 6 READY BOT FILES:\n\n${lines}`,
        [
          [{ text: '🛒 Buy Bots Individually', callback_data: 'cat:bot' }],
          [{ text: `💎 Buy Full Pack (₹${price})`, callback_data: 'buyitem:bundle:all-in-one' }],
          [{ text: '📦 My Orders & Download', callback_data: 'bot_myorders' }],
        ]
      );
      res.json({ ok: true });
      return;
    }

    if (lowerText.startsWith('/panels') || lowerText.startsWith('/menu')) {
      writeStore(store);
      await sendBuyerStoreMenu(token, store, chatId, undefined, {
        isOwner: isOwnerSender,
        firstName,
        username,
      });
      res.json({ ok: true });
      return;
    }

    if (lowerText.startsWith('/howto') || lowerText.startsWith('/help')) {
      writeStore(store);
      await sendTelegramMessageWithMarkup(
        token,
        chatId,
        [
          `📖 HOW TO USE BLACKX ERA BOTS (PHONE / TERMUX YA PC):`,
          ``,
          `Step 1: Telegram par @BotFather se naya bot banayein aur BOT_TOKEN copy karein.`,
          `Step 2: Is bot ko /myid bhejkar apna OWNER_ID copy karein.`,
          `Step 3: Downloaded .py file me BOT_TOKEN, OWNER_ID aur UPI_ID (ya Panel API key) dalein.`,
          `Step 4: Phone (Termux) ya PC/VPS par run karein:`,
          `  pkg install python -y`,
          `  pip install pyTelegramBotAPI requests telethon`,
          `  python blackxera_tg_account_selling_bot.py`,
          ``,
          `Step 5: Account Panels (Lolzteam / HStock / DarkStore / DragonSIM / AccsMarket) me $1-$5 USDT/LTC test balance add karke pehla account verify karein!`,
        ].join('\n'),
        [
          [{ text: '💳 Recharge Wallet (Min ₹200)', callback_data: 'bot_recharge' }],
          [{ text: '🛒 Open Store Menu', callback_data: 'buyer_menu' }],
        ]
      );
      res.json({ ok: true });
      return;
    }

    if (lowerText.startsWith('/websites')) {
      writeStore(store);
      const items = BACKEND_STORE_CATALOG.filter((x) => x.category === 'website');
      const lines = items
        .map((it, idx) => `${idx + 1}. ${it.title} — ₹${getLiveCatalogItemPrice(store, it.id)}`)
        .join('\n');
      const rows = items.map((it) => [
        { text: `🌐 Buy ${it.shortLabel} (₹${getLiveCatalogItemPrice(store, it.id)})`, callback_data: `buyitem:${it.id}` },
      ]);
      rows.push([{ text: '⬅️ Back to Menu', callback_data: 'buyer_menu' }]);
      await sendTelegramMessageWithMarkup(
        token,
        chatId,
        `🌐 READY-TO-DEPLOY WEBSITES (HTML & Full Store):\n\n${lines}`,
        rows
      );
      res.json({ ok: true });
      return;
    }

    // Direct 12-Digit UTR Payment Submission right inside Telegram Bot Chat! (Recharges first, then Item Checkout)
    if (/^\d{12}$/.test(text)) {
      const cleanUtr = text;
      const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
      const recharges = Array.isArray(store.walletRecharges) ? store.walletRecharges : [];
      const alerts = Array.isArray(store.paymentAlerts) ? store.paymentAlerts : [];

      const dupOrder = orders.find((o) => o.utr === cleanUtr && o.status !== 'revoked');
      const dupRch = recharges.find((r) => r.utr === cleanUtr && r.status !== 'revoked');
      if (dupOrder || dupRch) {
        writeStore(store);
        await sendTelegramLongText(
          token,
          chatId,
          `❌ Yeh UTR (${cleanUtr}) pehle hi ${dupOrder ? `Order ${dupOrder.orderId}` : `Recharge ${dupRch!.rechargeId}`} me use ho chuka hai. Nayi payment ka 12-digit UTR bhejein.`
        );
        res.json({ ok: true });
        return;
      }

      const pendingRch = store.pendingBotRecharges?.[chatId];
      if (pendingRch) {
        const snap = buildBotUserSnapshot(store, chatId, { firstName, username });
        const amountInr = Math.max(200, pendingRch.amountInr);
        const alertMatch = alerts.find((a) => a.utr === cleanUtr && a.amountInr >= amountInr);
        const rechargeId = `RCH-${Math.floor(10000 + Math.random() * 89999)}`;
        const nowLabel = new Date().toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        });

        const newRch: WalletRechargeRecord = {
          rechargeId,
          buyerName: snap.displayName,
          buyerGmail: snap.userAcc?.gmail,
          buyerTelegram: username ? `@${username}` : chatId,
          buyerChatId: chatId,
          amountInr,
          utr: cleanUtr,
          status: 'pending',
          verifiedBy: 'none',
          note: 'Waiting Owner confirmation.',
          createdAt: nowLabel,
          timestamp: Date.now(),
        };

        if (store.pendingBotRecharges) {
          delete store.pendingBotRecharges[chatId];
        }

        if (alertMatch) {
          await applyRechargeStatus(store, newRch, 'verified', alertMatch.source);
          store.walletRecharges = [newRch, ...recharges];
          writeStore(store);
        } else {
          store.walletRecharges = [newRch, ...recharges];
          const ownerAlert = await notifyOwnerPendingRechargeInTelegram(store, newRch);
          writeStore(store);
          await sendTelegramMessageWithMarkup(
            token,
            chatId,
            [
              `✅ Recharge UTR ${cleanUtr} Submit Ho Gaya! (${rechargeId} · ₹${amountInr})`,
              ownerAlert.sent
                ? `Approval request seedha Owner (${store.settings.ownerHandle || '@DEVELOPERxEra'}) ke Telegram me bhej di gayi hai.`
                : `Owner approve karte hi ₹${amountInr} aapke BlackXera Wallet me add ho jayenge.`,
            ].join('\n\n'),
            [[{ text: '👤 Check Wallet Balance', callback_data: 'bot_profile' }]]
          );
        }
        res.json({ ok: true });
        return;
      }

      const pendingSel = store.pendingBotSelections?.[chatId];
      const chosenItem = getBackendCatalogItem(pendingSel?.itemId || 'bundle:all-in-one');
      const amountInr = pendingSel?.amountInr || getLiveCatalogItemPrice(store, chosenItem.id);
      const alertMatch = alerts.find((a) => a.utr === cleanUtr && a.amountInr >= amountInr);
      const isAutoVerified = Boolean(alertMatch);
      const orderId = `BOT-${Math.floor(10000 + Math.random() * 89999)}`;
      const nowLabel = new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

      const newOrder: StartupPurchaseRecord = {
        orderId,
        buyerName: firstName || username || `TG-${chatId}`,
        buyerGmail: `${(cleanUserLower || `tg${chatId}`).replace(/[^a-z0-9._+-]/g, '')}@gmail.com`,
        buyerTelegram: username ? `@${username}` : chatId,
        buyerChatId: chatId,
        itemId: chosenItem.id,
        itemCategory: chosenItem.category,
        appFocus: chosenItem.title,
        utr: cleanUtr,
        amountInr,
        status: isAutoVerified ? 'verified' : 'pending',
        verifiedBy: isAutoVerified ? alertMatch!.source : 'none',
        verificationNote: isAutoVerified
          ? `Real UPI credit matched automatically (UTR ${cleanUtr}).`
          : 'Waiting Owner payment confirmation in Bot/Admin Panel.',
        deliveredDirect: false,
        createdAt: nowLabel,
        timestamp: Date.now(),
      };

      if (isAutoVerified) {
        const delivery = await dispatchTelegramForVerifiedOrder(store, newOrder);
        newOrder.deliveredDirect = delivery.deliveredDirect;
        newOrder.claimDeepLink = delivery.claimDeepLink;
        store.startupOrders = [newOrder, ...orders];
        writeStore(store);
      } else {
        store.startupOrders = [newOrder, ...orders];
        const ownerAlert = await notifyOwnerPendingPaymentInTelegram(store, newOrder);
        writeStore(store);
        await sendTelegramMessageWithMarkup(
          token,
          chatId,
          [
            `✅ UTR ${cleanUtr} Submit Ho Gaya! (Order: ${orderId})`,
            ownerAlert.sent
              ? `Approval request seedha Owner (${store.settings.ownerHandle || '@DEVELOPERxEra'}) ke Telegram me bhej di gayi hai.`
              : `Owner check karke approve karte hi sabhi panel links + 6 BlackX Era .py bot files yahin mil jayenge.`,
          ].join('\n\n'),
          [[{ text: '📦 Check Order Status', callback_data: 'bot_myorders' }]]
        );
      }
      res.json({ ok: true });
      return;
    }

    // Handle /start, /start login_<userId>, /start <ORDER_ID>, or /orders
    const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
    const users = Array.isArray(store.startupUsers) ? store.startupUsers : [];
    const startArg = lowerText.startsWith('/start')
      ? text.replace(/^\/start\s*/i, '').trim()
      : '';

    let linkedUser: StartupAccountRecord | undefined;
    if (startArg.startsWith('login_')) {
      const uid = startArg.slice('login_'.length).trim();
      linkedUser = users.find((u) => u.id === uid);
      if (linkedUser) {
        const cleanProfileTg = (linkedUser.telegramId || '').replace(/^@/, '').trim().toLowerCase();
        if (cleanProfileTg && !/^-?\d+$/.test(cleanProfileTg) && cleanProfileTg !== cleanUserLower) {
          store.telegramSubscribers = [
            {
              chatId,
              username: cleanProfileTg,
              firstName: linkedUser.name || firstName,
              updatedAt: Date.now(),
            },
            ...store.telegramSubscribers,
          ].slice(0, 500);
        }
        if (isOwnerAdminEmail(linkedUser.gmail)) {
          store.settings.ownerChatId = chatId;
        }
      }
    }

    let matchedOrder: StartupPurchaseRecord | undefined;
    if (startArg && !startArg.startsWith('login_')) {
      matchedOrder = orders.find((o) => o.orderId.toLowerCase() === startArg.toLowerCase());
    }
    if (!matchedOrder && !isOwnerSender) {
      matchedOrder = orders.find((o) => {
        const tg = (o.buyerTelegram || '').trim().toLowerCase().replace(/^@/, '');
        return (
          o.buyerChatId === chatId ||
          tg === chatId ||
          (cleanUserLower && tg === cleanUserLower) ||
          (linkedUser && o.buyerGmail === linkedUser.gmail)
        );
      });
    }

    if (matchedOrder && (startArg || matchedOrder.status === 'pending')) {
      matchedOrder.buyerChatId = chatId;
      if (matchedOrder.status === 'verified' && startArg && !startArg.startsWith('login_')) {
        const delivery = await dispatchTelegramForVerifiedOrder(store, matchedOrder);
        matchedOrder.deliveredDirect = delivery.deliveredDirect;
        matchedOrder.claimDeepLink = delivery.claimDeepLink;
        store.startupOrders = orders.map((o) =>
          o.orderId === matchedOrder!.orderId ? matchedOrder! : o
        );
        writeStore(store);
        res.json({ ok: true });
        return;
      }

      if (matchedOrder.status === 'pending') {
        store.startupOrders = orders.map((o) =>
          o.orderId === matchedOrder!.orderId ? matchedOrder! : o
        );
        writeStore(store);
        await sendTelegramMessageWithMarkup(
          token,
          chatId,
          `⏳ Order ${matchedOrder.orderId} (₹${matchedOrder.amountInr} · UTR ${matchedOrder.utr}) Connected!\n\nAbhi Owner verification pending me hai. Jaise hi Owner Bot me Approve dabayenge, saare panel links + bots yahin aa jayenge.`,
          [
            [{ text: '📦 Refresh My Order', callback_data: 'bot_myorders' }],
            [{ text: '💳 Store & Wallet Menu', callback_data: 'buyer_menu' }],
          ]
        );
        res.json({ ok: true });
        return;
      }
    }

    writeStore(store);
    await sendBuyerStoreMenu(
      token,
      store,
      chatId,
      linkedUser
        ? `🚀 ${store.settings.brandName} Connected!\n\nWelcome ${linkedUser.name} (${linkedUser.gmail})! Aapka web account & Wallet Bot se sync ho chuke hain.`
        : undefined,
      {
        isOwner: isOwnerSender,
        firstName,
        username,
        userAcc: linkedUser,
      }
    );
    res.json({ ok: true });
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

  app.post('/api/startup/auth', async (req, res) => {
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

    // Ensure website-hosted Telegram Bot webhook stays live when user logs in
    const activeToken = (store.settings.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || '').trim();
    if (activeToken && activeToken.includes(':') && !store.settings.telegramBotWebhookUrl) {
      const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '');
      const protoHeader = String(req.headers['x-forwarded-proto'] || 'https');
      const wh = await registerTelegramWebhookForToken(activeToken, hostHeader, protoHeader, {
        botUsername: store.settings.telegramBotUsername,
        ownerChatId: store.settings.ownerChatId,
      });
      if (wh.ok && wh.webhookUrl) {
        store.settings.telegramBotWebhookUrl = wh.webhookUrl;
      }
    }

    const buildBotInfoForUser = (userId: string) => {
      const botUsername = (
        store.settings.telegramBotUsername ||
        process.env.TELEGRAM_BOT_USERNAME ||
        ''
      )
        .replace(/^@/, '')
        .trim();
      const botStartLink = botUsername
        ? `https://t.me/${botUsername}?start=${encodeURIComponent(`login_${userId}`)}`
        : '';
      return { botUsername, botStartLink };
    };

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
      if (isOwnerAdminEmail(cleanGmail) && /^-?\d+$/.test(cleanTg)) {
        store.settings.ownerChatId = cleanTg;
      }
      store.startupUsers = [created, ...users];
      writeStore(store);
      const { botUsername, botStartLink } = buildBotInfoForUser(created.id);
      const balanceInr = getUserWalletBalance(store, {
        gmail: created.gmail,
        telegram: created.telegramId,
      });
      res.json({
        ok: true,
        botUsername,
        botStartLink,
        user: {
          id: created.id,
          name: created.name,
          gmail: created.gmail,
          telegramId: created.telegramId,
          joinedAt: created.joinedAt,
          lastLoginAt: created.lastLoginAt,
          isAdmin: isOwnerAdminEmail(created.gmail),
          walletBalanceInr: balanceInr,
        },
      });
      return;
    }

    let userAccount = existing;

    // Serverless cold-start recovery so Owner & returning buyers don't hit 404 after /tmp resets
    if (!userAccount) {
      if (isOwnerAdminEmail(cleanGmail)) {
        const expectedAdminPass = store.settings.masterPassword || 'admin123';
        if (cleanPass !== expectedAdminPass) {
          res.status(401).json({
            ok: false,
            error: 'Owner Gmail Sign In ke liye Admin password daalein (default: admin123).',
          });
          return;
        }
        userAccount = {
          id: `usr-owner-${Date.now()}`,
          name: cleanName || 'Owner Admin',
          gmail: cleanGmail,
          telegramId: cleanTg || store.settings.ownerHandle || '@DEVELOPERxEra',
          passwordHash: hash,
          joinedAt: nowLabel,
          lastLoginAt: nowLabel,
          createdTimestamp: Date.now(),
        };
        store.startupUsers = [userAccount, ...users];
      } else {
        userAccount = {
          id: `usr-${Date.now()}`,
          name: cleanName || cleanGmail.split('@')[0],
          gmail: cleanGmail,
          telegramId: cleanTg,
          passwordHash: hash,
          joinedAt: nowLabel,
          lastLoginAt: nowLabel,
          createdTimestamp: Date.now(),
        };
        store.startupUsers = [userAccount, ...users];
      }
    } else if (userAccount.passwordHash !== hash) {
      res.status(401).json({ ok: false, error: 'Galat password hai.' });
      return;
    } else {
      userAccount.lastLoginAt = nowLabel;
      if (cleanTg) userAccount.telegramId = cleanTg;
      store.startupUsers = users.map((u) => (u.id === userAccount!.id ? userAccount! : u));
    }

    if (
      isOwnerAdminEmail(cleanGmail) &&
      /^-?\d+$/.test((userAccount.telegramId || cleanTg || '').trim())
    ) {
      store.settings.ownerChatId = (userAccount.telegramId || cleanTg).trim();
    }
    const balanceInr = getUserWalletBalance(store, {
      gmail: userAccount.gmail,
      telegram: userAccount.telegramId,
    });
    writeStore(store);

    const allOrders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
    const userOrders = allOrders
      .filter((o) => o.buyerGmail === cleanGmail)
      .map((o) => ({
        ...o,
        deliveredKitText:
          o.status === 'verified' ? buildDeliveredTextForOrder(store, o) : undefined,
      }));
    const { botUsername, botStartLink } = buildBotInfoForUser(userAccount.id);

    res.json({
      ok: true,
      botUsername,
      botStartLink,
      user: {
        id: userAccount.id,
        name: userAccount.name,
        gmail: userAccount.gmail,
        telegramId: userAccount.telegramId,
        joinedAt: userAccount.joinedAt,
        lastLoginAt: userAccount.lastLoginAt,
        isAdmin: isOwnerAdminEmail(userAccount.gmail),
        walletBalanceInr: balanceInr,
      },
      orders: userOrders,
    });
  });

  app.get('/api/startup/public-bot', (_req, res) => {
    const store = readStore();
    const hasToken = Boolean(
      (store.settings.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || '').trim()
    );
    const botUsername = (
      store.settings.telegramBotUsername ||
      process.env.TELEGRAM_BOT_USERNAME ||
      'BlackXeraDeliveryBot'
    )
      .replace(/^@/, '')
      .trim();
    const vaultFilesCount = Array.isArray(store.telegramVaultItems)
      ? store.telegramVaultItems.length
      : 0;
    res.json({
      ok: true,
      botUsername,
      botConnected: hasToken,
      webhookUrl: store.settings.telegramBotWebhookUrl || '',
      vaultFilesCount,
      upiId: (store.settings.upiId || process.env.OWNER_UPI_ID || 'sihagchoudhary1@fam').trim(),
      startupPriceInr: getLiveCatalogItemPrice(store, 'bundle:all-in-one'),
      itemPrices: store.settings.itemPrices || {},
    });
  });

  app.get('/api/startup/wallet', (req, res) => {
    const gmail = String(req.query.gmail || '').trim().toLowerCase();
    const telegram = String(req.query.telegram || '').trim();
    const chatId = String(req.query.chatId || '').trim();
    if (!gmail && !telegram && !chatId) {
      res.status(400).json({ ok: false, error: 'gmail, telegram or chatId required' });
      return;
    }
    const store = readStore();
    const balanceInr = getUserWalletBalance(store, { gmail, telegram, chatId });
    const recharges = (Array.isArray(store.walletRecharges) ? store.walletRecharges : []).filter(
      (r) =>
        (gmail && r.buyerGmail?.toLowerCase() === gmail) ||
        (chatId && r.buyerChatId === chatId) ||
        (telegram &&
          r.buyerTelegram.toLowerCase().replace(/^@/, '') ===
            telegram.toLowerCase().replace(/^@/, ''))
    );
    writeStore(store);
    res.json({ ok: true, balanceInr, recharges });
  });

  app.post('/api/startup/wallet/recharge', async (req, res) => {
    const { buyerName, buyerGmail, buyerTelegram, amountInr, utr } = req.body as {
      buyerName?: string;
      buyerGmail?: string;
      buyerTelegram?: string;
      amountInr?: number;
      utr?: string;
    };
    const store = readStore();
    const cleanGmail = (buyerGmail || '').trim().toLowerCase();
    const cleanUtr = (utr || '').replace(/\s+/g, '');
    const cleanTg = (buyerTelegram || '').trim();
    const parsedAmt = Math.round(Number(amountInr || 0));

    if (!cleanGmail || !/^[a-z0-9._%+-]+@gmail\.com$/.test(cleanGmail)) {
      res.status(400).json({ ok: false, error: 'Valid @gmail.com address required.' });
      return;
    }
    if (!Number.isFinite(parsedAmt) || parsedAmt < 200) {
      res.status(400).json({ ok: false, error: 'Minimum wallet recharge ₹200 hai.' });
      return;
    }
    if (!/^\d{12}$/.test(cleanUtr)) {
      res.status(400).json({ ok: false, error: 'Valid 12-digit numeric UPI UTR required.' });
      return;
    }

    const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
    const recharges = Array.isArray(store.walletRecharges) ? store.walletRecharges : [];
    const dupOrder = orders.find((o) => o.utr === cleanUtr && o.status !== 'revoked');
    const dupRch = recharges.find((r) => r.utr === cleanUtr && r.status !== 'revoked');
    if (dupOrder || dupRch) {
      res.status(409).json({
        ok: false,
        error: `Yeh UTR (${cleanUtr}) pehle hi use ho chuka hai.`,
      });
      return;
    }

    const alerts = Array.isArray(store.paymentAlerts) ? store.paymentAlerts : [];
    let matchedSource: 'webhook' | 'imap' | 'none' = 'none';
    const webhookMatch = alerts.find((a) => a.utr === cleanUtr && a.amountInr >= parsedAmt);
    if (webhookMatch) {
      matchedSource = webhookMatch.source;
    } else {
      const imapEmail = (store.settings.imapEmail || process.env.IMAP_EMAIL || '').trim();
      const imapPass = (store.settings.imapAppPassword || process.env.IMAP_APP_PASSWORD || '').trim();
      if (imapEmail && imapPass) {
        const imapRes = await verifyPaymentViaImap(imapEmail, imapPass, cleanUtr, parsedAmt);
        if (imapRes.matched) matchedSource = 'imap';
      }
    }

    const rechargeId = `RCH-${Math.floor(10000 + Math.random() * 89999)}`;
    const nowLabel = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const knownChat = resolveBuyerTelegramChatId(store, {
      orderId: rechargeId,
      buyerName: buyerName || cleanGmail.split('@')[0],
      buyerGmail: cleanGmail,
      buyerTelegram: cleanTg || '@buyer',
      appFocus: 'Wallet Recharge',
      utr: cleanUtr,
      amountInr: parsedAmt,
      status: 'pending',
      deliveredDirect: false,
      createdAt: nowLabel,
      timestamp: Date.now(),
    });

    const record: WalletRechargeRecord = {
      rechargeId,
      buyerName: (buyerName || cleanGmail.split('@')[0]).trim(),
      buyerGmail: cleanGmail,
      buyerTelegram: cleanTg || '@buyer',
      buyerChatId: knownChat || undefined,
      amountInr: parsedAmt,
      utr: cleanUtr,
      status: 'pending',
      verifiedBy: 'none',
      note: 'Waiting Owner confirmation.',
      createdAt: nowLabel,
      timestamp: Date.now(),
    };

    let balanceInr = getUserWalletBalance(store, { gmail: cleanGmail, telegram: cleanTg });
    let ownerNotified = false;
    if (matchedSource !== 'none') {
      balanceInr = await applyRechargeStatus(store, record, 'verified', matchedSource);
    } else {
      const notify = await notifyOwnerPendingRechargeInTelegram(store, record);
      ownerNotified = notify.sent;
    }

    store.walletRecharges = [record, ...recharges];
    writeStore(store);

    res.json({
      ok: true,
      verified: record.status === 'verified',
      ownerNotified,
      balanceInr,
      recharge: record,
    });
  });

  app.get('/api/startup/wallet/recharge-status', async (req, res) => {
    const rechargeId = String(req.query.rechargeId || '').trim();
    if (!rechargeId) {
      res.status(400).json({ ok: false, error: 'rechargeId required' });
      return;
    }
    const store = readStore();
    const recharges = Array.isArray(store.walletRecharges) ? store.walletRecharges : [];
    const target = recharges.find((r) => r.rechargeId === rechargeId);
    if (!target) {
      res.status(404).json({ ok: false, error: 'Recharge not found' });
      return;
    }
    if (target.status === 'pending') {
      const alerts = Array.isArray(store.paymentAlerts) ? store.paymentAlerts : [];
      const alertMatch = alerts.find((a) => a.utr === target.utr && a.amountInr >= target.amountInr);
      let source: 'webhook' | 'imap' | null = alertMatch ? alertMatch.source : null;
      if (!source) {
        const imapEmail = (store.settings.imapEmail || process.env.IMAP_EMAIL || '').trim();
        const imapPass = (store.settings.imapAppPassword || process.env.IMAP_APP_PASSWORD || '').trim();
        if (imapEmail && imapPass) {
          const imapRes = await verifyPaymentViaImap(imapEmail, imapPass, target.utr, target.amountInr);
          if (imapRes.matched) source = 'imap';
        }
      }
      if (source) {
        await applyRechargeStatus(store, target, 'verified', source);
        store.walletRecharges = recharges.map((r) => (r.rechargeId === target.rechargeId ? target : r));
        writeStore(store);
      }
    }
    const balanceInr = getUserWalletBalance(store, {
      gmail: target.buyerGmail,
      chatId: target.buyerChatId,
      telegram: target.buyerTelegram,
    });
    res.json({ ok: true, balanceInr, recharge: target });
  });

  app.post('/api/startup/wallet/purchase', async (req, res) => {
    const { buyerName, buyerGmail, buyerTelegram, itemId } = req.body as {
      buyerName?: string;
      buyerGmail?: string;
      buyerTelegram?: string;
      itemId?: string;
    };
    const store = readStore();
    const cleanGmail = (buyerGmail || '').trim().toLowerCase();
    const cleanTg = (buyerTelegram || '').trim();
    if (!cleanGmail || !/^[a-z0-9._%+-]+@gmail\.com$/.test(cleanGmail)) {
      res.status(400).json({ ok: false, error: 'Valid @gmail.com required for wallet purchase.' });
      return;
    }
    const itemObj = getBackendCatalogItem(itemId);
    const price = getLiveCatalogItemPrice(store, itemObj.id);
    const currentBalance = getUserWalletBalance(store, { gmail: cleanGmail, telegram: cleanTg });
    if (currentBalance < price) {
      res.status(400).json({
        ok: false,
        error: `Wallet balance kam hai (₹${currentBalance}). Required ₹${price}. Pehle Wallet Recharge karein!`,
        balanceInr: currentBalance,
      });
      return;
    }

    const newBalance = adjustUserWalletBalance(store, { gmail: cleanGmail, telegram: cleanTg }, -price);
    const orderId = `WAL-${Math.floor(10000 + Math.random() * 89999)}`;
    const nowLabel = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const record: StartupPurchaseRecord = {
      orderId,
      buyerName: (buyerName || cleanGmail.split('@')[0]).trim(),
      buyerGmail: cleanGmail,
      buyerTelegram: cleanTg || '@buyer',
      itemId: itemObj.id,
      itemCategory: itemObj.category,
      appFocus: itemObj.title,
      utr: `WALLET-${Date.now().toString().slice(-6)}`,
      amountInr: price,
      status: 'verified',
      verifiedBy: 'admin',
      verificationNote: `Paid via BlackXera Wallet (Remaining balance ₹${newBalance}).`,
      deliveredDirect: false,
      createdAt: nowLabel,
      timestamp: Date.now(),
    };

    const delivery = await dispatchTelegramForVerifiedOrder(store, record);
    record.deliveredDirect = delivery.deliveredDirect;
    record.claimDeepLink = delivery.claimDeepLink;
    if (delivery.chatId) record.buyerChatId = delivery.chatId;

    const existingOrders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
    store.startupOrders = [record, ...existingOrders];
    writeStore(store);

    res.json({
      ok: true,
      balanceInr: newBalance,
      order: {
        ...record,
        deliveredKitText: buildDeliveredTextForOrder(store, record),
      },
    });
  });

  app.post('/api/startup/orders', async (req, res) => {
    const body = req.body as Partial<StartupPurchaseRecord> & {
      botConfig?: {
        botToken?: string;
        botUsername?: string;
        vaultChatId?: string;
        messageIds?: string;
      };
    };
    const store = readStore();
    const cleanGmail = (body.buyerGmail || '').trim().toLowerCase();
    const cleanUtr = (body.utr || '').replace(/\s+/g, '');
    const cleanTg = (body.buyerTelegram || '').trim();
    const resolvedItem = getBackendCatalogItem(body.itemId);
    const amountInr = getLiveCatalogItemPrice(store, resolvedItem.id);

    if (!cleanGmail || !/^[a-z0-9._%+-]+@gmail\.com$/.test(cleanGmail)) {
      res.status(400).json({ ok: false, error: 'Valid @gmail.com address required.' });
      return;
    }
    if (!/^\d{12}$/.test(cleanUtr)) {
      res.status(400).json({
        ok: false,
        error: 'Valid 12-digit numeric UPI UTR / Reference number required.',
      });
      return;
    }
    if (!cleanTg) {
      res.status(400).json({ ok: false, error: 'Telegram @username or Chat ID required.' });
      return;
    }

    const list = Array.isArray(store.startupOrders) ? store.startupOrders : [];
    const alerts = Array.isArray(store.paymentAlerts) ? store.paymentAlerts : [];
    const targetOrderId =
      (body.orderId || '').trim() || `ST-${Math.floor(10000 + Math.random() * 89999)}`;

    // Prevent reusing the same UTR across different orders
    const duplicateUtr = list.find(
      (o) =>
        o.utr === cleanUtr &&
        o.orderId !== targetOrderId &&
        o.status !== 'revoked'
    );
    if (duplicateUtr) {
      res.status(409).json({
        ok: false,
        error: `Yeh UTR (${cleanUtr}) pehle hi Order ${duplicateUtr.orderId} me use ho chuka hai.`,
      });
      return;
    }

    // Check real payment alerts (phone webhook OR Gmail IMAP FamPay/Bank email)
    let matchedMethod: 'webhook' | 'imap' | 'none' = 'none';
    let verificationNote =
      'Payment verification pending — jab UPI par ₹' +
      amountInr +
      ' receive confirm hoga tabhi approve aur auto-deliver hoga.';

    const webhookMatch = alerts.find(
      (a) => a.utr === cleanUtr && a.amountInr >= amountInr
    );

    if (webhookMatch) {
      matchedMethod = webhookMatch.source;
      verificationNote = `Real UPI credit confirmed (${webhookMatch.source.toUpperCase()} · ₹${webhookMatch.amountInr}).`;
    } else {
      const imapEmail = (store.settings.imapEmail || process.env.IMAP_EMAIL || '').trim();
      const imapPass = (
        store.settings.imapAppPassword ||
        process.env.IMAP_APP_PASSWORD ||
        ''
      ).trim();

      if (imapEmail && imapPass) {
        const imapRes = await verifyPaymentViaImap(imapEmail, imapPass, cleanUtr, amountInr);
        if (imapRes.matched) {
          matchedMethod = 'imap';
          verificationNote = imapRes.snippet || 'Gmail bank/FamPay alert verified.';
          store.paymentAlerts = [
            {
              id: `imap-${Date.now()}`,
              utr: cleanUtr,
              amountInr,
              senderText: verificationNote,
              source: 'imap' as const,
              receivedAt: Date.now(),
            },
            ...alerts,
          ].slice(0, 150);
        }
      }
    }

    const nowLabel = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const isVerified = matchedMethod !== 'none';

    // If backend cold-started without Bot settings, hydrate safe bot settings passed from storefront config
    if (body.botConfig?.botToken && !store.settings.telegramBotToken) {
      store.settings.telegramBotToken = body.botConfig.botToken.trim();
    }
    if (body.botConfig?.botUsername && !store.settings.telegramBotUsername) {
      store.settings.telegramBotUsername = body.botConfig.botUsername.replace(/^@/, '').trim();
    }
    if (body.botConfig?.vaultChatId && (!store.settings.telegramVaultChatId || store.settings.telegramVaultChatId === '-100')) {
      store.settings.telegramVaultChatId = body.botConfig.vaultChatId.trim();
    }
    if (body.botConfig?.messageIds && !store.settings.telegramDefaultMsgIds) {
      store.settings.telegramDefaultMsgIds = body.botConfig.messageIds.trim();
    }

    const record: StartupPurchaseRecord = {
      orderId: targetOrderId,
      buyerName: (body.buyerName || cleanGmail.split('@')[0]).trim(),
      buyerGmail: cleanGmail,
      buyerTelegram: cleanTg,
      itemId: body.itemId ? resolvedItem.id : undefined,
      itemCategory: body.itemId ? resolvedItem.category : 'bundle',
      appFocus: (body.appFocus || resolvedItem.title).trim(),
      utr: cleanUtr,
      amountInr,
      status: isVerified ? 'verified' : 'pending',
      verifiedBy: matchedMethod,
      verificationNote,
      deliveredDirect: false,
      claimDeepLink: undefined,
      createdAt: body.createdAt || nowLabel,
      timestamp: Date.now(),
    };

    const knownChatId = resolveBuyerTelegramChatId(store, record);
    if (knownChatId) {
      record.buyerChatId = knownChatId;
    }

    const activeBotUser = (
      body.botConfig?.botUsername ||
      store.settings.telegramBotUsername ||
      process.env.TELEGRAM_BOT_USERNAME ||
      ''
    )
      .replace(/^@/, '')
      .trim();
    if (activeBotUser) {
      record.claimDeepLink = `https://t.me/${activeBotUser}?start=${encodeURIComponent(record.orderId)}`;
    }

    let ownerNotified = false;
    if (isVerified) {
      const delivery = await dispatchTelegramForVerifiedOrder(store, record, body.botConfig);
      record.deliveredDirect = delivery.deliveredDirect;
      record.claimDeepLink = delivery.claimDeepLink;
    } else {
      const notifyRes = await notifyOwnerPendingPaymentInTelegram(store, record);
      ownerNotified = notifyRes.sent;
    }

    store.startupOrders = [record, ...list.filter((o) => o.orderId !== record.orderId)];
    writeStore(store);

    res.json({
      ok: true,
      verified: isVerified,
      ownerNotified,
      order: {
        ...record,
        deliveredKitText: isVerified
          ? buildDeliveredTextForOrder(store, record)
          : undefined,
      },
    });
  });

  app.get('/api/startup/order-status', async (req, res) => {
    const orderId = String(req.query.orderId || '').trim();
    if (!orderId) {
      res.status(400).json({ ok: false, error: 'orderId required' });
      return;
    }

    const store = readStore();
    const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
    const alerts = Array.isArray(store.paymentAlerts) ? store.paymentAlerts : [];
    const target = orders.find((o) => o.orderId === orderId);

    if (!target) {
      res.status(404).json({ ok: false, error: 'Order not found' });
      return;
    }

    if (target.status === 'pending') {
      const alertMatch = alerts.find(
        (a) => a.utr === target.utr && a.amountInr >= target.amountInr
      );
      let verifiedSource: 'webhook' | 'imap' | null = alertMatch ? alertMatch.source : null;
      let note = alertMatch
        ? `Payment matched via ${alertMatch.source.toUpperCase()} (UTR ${target.utr}).`
        : '';

      if (!verifiedSource) {
        const imapEmail = (store.settings.imapEmail || process.env.IMAP_EMAIL || '').trim();
        const imapPass = (
          store.settings.imapAppPassword ||
          process.env.IMAP_APP_PASSWORD ||
          ''
        ).trim();
        if (imapEmail && imapPass) {
          const imapRes = await verifyPaymentViaImap(
            imapEmail,
            imapPass,
            target.utr,
            target.amountInr
          );
          if (imapRes.matched) {
            verifiedSource = 'imap';
            note = imapRes.snippet || 'Verified via Gmail payment alert.';
            store.paymentAlerts = [
              {
                id: `imap-${Date.now()}`,
                utr: target.utr,
                amountInr: target.amountInr,
                senderText: note,
                source: 'imap' as const,
                receivedAt: Date.now(),
              },
              ...alerts,
            ].slice(0, 150);
          }
        }
      }

      if (verifiedSource) {
        target.status = 'verified';
        target.verifiedBy = verifiedSource;
        target.verificationNote = note;
        const delivery = await dispatchTelegramForVerifiedOrder(store, target);
        target.deliveredDirect = delivery.deliveredDirect;
        target.claimDeepLink = delivery.claimDeepLink;
        store.startupOrders = orders.map((o) => (o.orderId === target.orderId ? target : o));
        writeStore(store);
      }
    }

    res.json({
      ok: true,
      order: {
        ...target,
        deliveredKitText:
          target.status === 'verified'
            ? buildDeliveredTextForOrder(store, target)
            : undefined,
      },
    });
  });

  app.post('/api/startup/payment-webhook', async (req, res) => {
    const body = (req.body || {}) as {
      secret?: string;
      text?: string;
      message?: string;
      utr?: string;
      amount?: number | string;
    };
    const querySecret = typeof req.query.secret === 'string' ? req.query.secret : '';
    const incomingSecret = (body.secret || querySecret || '').trim();

    const store = readStore();
    const expectedSecret = (
      store.settings.webhookSecret ||
      process.env.PAYMENT_WEBHOOK_SECRET ||
      'bx-pay-2026'
    ).trim();

    if (!incomingSecret || incomingSecret !== expectedSecret) {
      res.status(401).json({ ok: false, error: 'Invalid webhook secret' });
      return;
    }

    const rawText = String(body.text || body.message || '').trim();
    const utrMatch = (body.utr || '').replace(/\s+/g, '') || (rawText.match(/\b(\d{12})\b/)?.[1] ?? '');
    const amtMatch =
      Number(body.amount) ||
      Number(rawText.match(/(?:rs\.?|inr|₹)\s*([0-9]+(?:\.[0-9]{1,2})?)/i)?.[1] ?? 0);

    if (!/^\d{12}$/.test(utrMatch)) {
      res.status(400).json({
        ok: false,
        error: 'Could not find a valid 12-digit UTR in notification payload.',
      });
      return;
    }

    const detectedAmount = amtMatch > 0 ? amtMatch : 0;
    const alerts = Array.isArray(store.paymentAlerts) ? store.paymentAlerts : [];
    const newAlert: PaymentAlertRecord = {
      id: `wh-${Date.now()}`,
      utr: utrMatch,
      amountInr: detectedAmount,
      senderText: rawText || `Webhook UTR ${utrMatch} ₹${detectedAmount}`,
      source: 'webhook',
      receivedAt: Date.now(),
    };
    store.paymentAlerts = [newAlert, ...alerts.filter((a) => a.utr !== utrMatch)].slice(0, 150);

    const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
    let approvedOrder: StartupPurchaseRecord | null = null;

    for (const order of orders) {
      if (
        order.status === 'pending' &&
        order.utr === utrMatch &&
        (detectedAmount === 0 || detectedAmount >= order.amountInr)
      ) {
        order.status = 'verified';
        order.verifiedBy = 'webhook';
        order.verificationNote = `Real payment webhook verified (UTR ${utrMatch} · ₹${detectedAmount || order.amountInr}).`;
        const delivery = await dispatchTelegramForVerifiedOrder(store, order);
        order.deliveredDirect = delivery.deliveredDirect;
        order.claimDeepLink = delivery.claimDeepLink;
        approvedOrder = order;
      }
    }

    const recharges = Array.isArray(store.walletRecharges) ? store.walletRecharges : [];
    for (const rch of recharges) {
      if (
        rch.status === 'pending' &&
        rch.utr === utrMatch &&
        (detectedAmount === 0 || detectedAmount >= rch.amountInr)
      ) {
        await applyRechargeStatus(store, rch, 'verified', 'webhook');
      }
    }

    store.startupOrders = orders;
    store.walletRecharges = recharges;
    writeStore(store);

    res.json({
      ok: true,
      recordedUtr: utrMatch,
      amountInr: detectedAmount,
      approvedOrderId: approvedOrder?.orderId || null,
    });
  });

  app.post('/api/startup/admin/ledger', (req, res) => {
    const { password, adminGmail } = req.body as {
      password?: string;
      adminGmail?: string;
    };
    if (!isOwnerAdminEmail(adminGmail)) {
      res.status(403).json({
        ok: false,
        error: 'Access Denied: Sirf owner Gmail hi Admin Panel khol sakta hai.',
      });
      return;
    }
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
      walletBalanceInr: getUserWalletBalance(store, { gmail: u.gmail, telegram: u.telegramId }),
    }));
    const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
    const walletRecharges = Array.isArray(store.walletRecharges) ? store.walletRecharges : [];
    const alerts = Array.isArray(store.paymentAlerts) ? store.paymentAlerts : [];

    res.json({
      ok: true,
      users,
      orders,
      walletRecharges,
      paymentAlertsCount: alerts.length,
      paymentConfig: {
        imapEmail: store.settings.imapEmail || '',
        hasImapPassword: Boolean(store.settings.imapAppPassword || process.env.IMAP_APP_PASSWORD),
        webhookSecret: store.settings.webhookSecret || 'bx-pay-2026',
        telegramBotUsername: store.settings.telegramBotUsername || '',
        hasBotToken: Boolean(store.settings.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN),
        telegramVaultChatId: store.settings.telegramVaultChatId || '-100',
        telegramDefaultMsgIds: store.settings.telegramDefaultMsgIds || '2,3,4',
        telegramBotWebhookUrl: store.settings.telegramBotWebhookUrl || '',
        ownerChatId: resolveOwnerTelegramChatId(store) || '',
        vaultFilesCount: Array.isArray(store.telegramVaultItems) ? store.telegramVaultItems.length : 0,
        broadcastChannels:
          store.settings.broadcastChannels || process.env.TELEGRAM_BROADCAST_CHANNELS || '',
        knownChannels: Array.isArray(store.knownChannels) ? store.knownChannels : [],
        customDeliveryPayload: store.settings.customDeliveryPayload || '',
        upiId: store.settings.upiId || 'sihagchoudhary1@fam',
        startupPriceInr: getLiveCatalogItemPrice(store, 'bundle:all-in-one'),
        itemPrices: store.settings.itemPrices || {},
      },
    });
  });

  app.post('/api/startup/admin/recharge-status', async (req, res) => {
    const { password, adminGmail, rechargeId, status } = req.body as {
      password?: string;
      adminGmail?: string;
      rechargeId?: string;
      status?: 'verified' | 'pending' | 'revoked';
    };
    if (!isOwnerAdminEmail(adminGmail)) {
      res.status(403).json({ ok: false, error: 'Owner Gmail only.' });
      return;
    }
    const store = readStore();
    const expected = store.settings.masterPassword || 'admin123';
    if (typeof password !== 'string' || password.trim() !== expected) {
      res.status(401).json({ ok: false, error: 'Invalid admin password' });
      return;
    }
    if (!rechargeId || (status !== 'verified' && status !== 'pending' && status !== 'revoked')) {
      res.status(400).json({ ok: false, error: 'Invalid rechargeId or status' });
      return;
    }
    const recharges = Array.isArray(store.walletRecharges) ? store.walletRecharges : [];
    const target = recharges.find((r) => r.rechargeId === rechargeId);
    if (!target) {
      res.status(404).json({ ok: false, error: 'Recharge request not found' });
      return;
    }
    const balanceInr = await applyRechargeStatus(store, target, status, 'admin');
    store.walletRecharges = recharges.map((r) => (r.rechargeId === target.rechargeId ? target : r));
    writeStore(store);
    res.json({ ok: true, balanceInr, walletRecharges: store.walletRecharges });
  });

  app.post('/api/startup/admin/add-wallet', (req, res) => {
    const { password, adminGmail, target, amountInr } = req.body as {
      password?: string;
      adminGmail?: string;
      target?: string;
      amountInr?: number;
    };
    if (!isOwnerAdminEmail(adminGmail)) {
      res.status(403).json({ ok: false, error: 'Owner Gmail only.' });
      return;
    }
    const store = readStore();
    const expected = store.settings.masterPassword || 'admin123';
    if (typeof password !== 'string' || password.trim() !== expected) {
      res.status(401).json({ ok: false, error: 'Invalid admin password' });
      return;
    }
    const cleanTarget = (target || '').trim();
    const amt = Math.round(Number(amountInr || 0));
    if (!cleanTarget || !Number.isFinite(amt) || amt === 0) {
      res.status(400).json({ ok: false, error: 'Valid buyer Gmail/@tg and non-zero amount required.' });
      return;
    }
    const isMail = cleanTarget.includes('@') && cleanTarget.toLowerCase().endsWith('.com');
    const isChat = /^-?\d+$/.test(cleanTarget);
    const balanceInr = adjustUserWalletBalance(
      store,
      {
        gmail: isMail ? cleanTarget.toLowerCase() : undefined,
        chatId: isChat ? cleanTarget : undefined,
        telegram: !isMail && !isChat ? cleanTarget : undefined,
      },
      amt
    );
    writeStore(store);
    res.json({ ok: true, target: cleanTarget, balanceInr });
  });

  app.post('/api/startup/admin/catalog-config', (req, res) => {
    const {
      password,
      adminGmail,
      startupPriceInr,
      upiId,
      itemPrices,
    } = req.body as {
      password?: string;
      adminGmail?: string;
      startupPriceInr?: number;
      upiId?: string;
      itemPrices?: Record<string, number>;
    };

    if (!isOwnerAdminEmail(adminGmail)) {
      res.status(403).json({ ok: false, error: 'Owner Gmail only.' });
      return;
    }
    const store = readStore();
    const expected = store.settings.masterPassword || 'admin123';
    if (typeof password !== 'string' || password.trim() !== expected) {
      res.status(401).json({ ok: false, error: 'Invalid admin password' });
      return;
    }

    if (typeof startupPriceInr === 'number' && (!Number.isFinite(startupPriceInr) || startupPriceInr < 200)) {
      res.status(400).json({ ok: false, error: 'All-In-One Pack price minimum ₹200 hona chahiye.' });
      return;
    }
    if (itemPrices && typeof itemPrices === 'object') {
      for (const [k, v] of Object.entries(itemPrices)) {
        if (typeof v === 'number' && (!Number.isFinite(v) || v < 200)) {
          res.status(400).json({
            ok: false,
            error: `Item "${k}" ka price ₹200 se kam nahi rakh sakte (Minimum ₹200).`,
          });
          return;
        }
      }
    }

    if (typeof upiId === 'string' && upiId.trim()) {
      store.settings.upiId = upiId.trim();
    }
    if (typeof startupPriceInr === 'number' && Number.isFinite(startupPriceInr) && startupPriceInr >= 200) {
      store.settings.startupPriceInr = Math.round(startupPriceInr);
    }
    if (itemPrices && typeof itemPrices === 'object') {
      const sanitized: Record<string, number> = { ...(store.settings.itemPrices || {}) };
      for (const [k, v] of Object.entries(itemPrices)) {
        if (typeof v === 'number' && Number.isFinite(v) && v >= 200) {
          sanitized[k] = Math.round(v);
        }
      }
      store.settings.itemPrices = sanitized;
    }

    writeStore(store);
    res.json({
      ok: true,
      upiId: store.settings.upiId || 'sihagchoudhary1@fam',
      startupPriceInr: getLiveCatalogItemPrice(store, 'bundle:all-in-one'),
      itemPrices: store.settings.itemPrices || {},
    });
  });

  app.post('/api/startup/admin/add-order', async (req, res) => {
    const {
      password,
      adminGmail,
      buyerName,
      buyerGmail,
      buyerTelegram,
      itemId,
      appFocus,
      amountInr,
      utr,
      status,
    } = req.body as {
      password?: string;
      adminGmail?: string;
      buyerName?: string;
      buyerGmail?: string;
      buyerTelegram?: string;
      itemId?: string;
      appFocus?: string;
      amountInr?: number;
      utr?: string;
      status?: 'verified' | 'pending';
    };

    if (!isOwnerAdminEmail(adminGmail)) {
      res.status(403).json({ ok: false, error: 'Owner Gmail only.' });
      return;
    }
    const store = readStore();
    const expected = store.settings.masterPassword || 'admin123';
    if (typeof password !== 'string' || password.trim() !== expected) {
      res.status(401).json({ ok: false, error: 'Invalid admin password' });
      return;
    }

    const cleanGmail = (buyerGmail || '').trim().toLowerCase();
    const cleanTg = (buyerTelegram || '').trim();
    if (!cleanGmail || !/^[a-z0-9._%+-]+@gmail\.com$/.test(cleanGmail)) {
      res.status(400).json({ ok: false, error: 'Buyer ka valid @gmail.com address daalein.' });
      return;
    }
    if (!cleanTg) {
      res.status(400).json({ ok: false, error: 'Buyer ka Telegram @username ya Chat ID daalein.' });
      return;
    }

    const itemObj = getBackendCatalogItem(itemId);
    const resolvedPrice =
      typeof amountInr === 'number' && Number.isFinite(amountInr) && amountInr >= 200
        ? Math.round(amountInr)
        : getLiveCatalogItemPrice(store, itemObj.id);
    const orderStatus: 'verified' | 'pending' = status === 'pending' ? 'pending' : 'verified';
    const orderId = `ADM-${Math.floor(10000 + Math.random() * 89999)}`;
    const cleanUtr = (utr || '').trim() || `ADMIN-${Date.now().toString().slice(-6)}`;

    const record: StartupPurchaseRecord = {
      orderId,
      buyerName: (buyerName || cleanGmail.split('@')[0]).trim(),
      buyerGmail: cleanGmail,
      buyerTelegram: cleanTg,
      itemId: itemObj.id,
      itemCategory: itemObj.category,
      appFocus: (appFocus || itemObj.title).trim(),
      utr: cleanUtr,
      amountInr: resolvedPrice,
      status: orderStatus,
      verifiedBy: orderStatus === 'verified' ? 'admin' : 'none',
      verificationNote:
        orderStatus === 'verified'
          ? 'Manually added & verified by Owner Admin Panel.'
          : 'Manually created as pending by Owner Admin Panel.',
      deliveredDirect: false,
      claimDeepLink: store.settings.telegramBotUsername
        ? `https://t.me/${store.settings.telegramBotUsername.replace(/^@/, '')}?start=${encodeURIComponent(orderId)}`
        : undefined,
      createdAt: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
      timestamp: Date.now(),
    };

    if (orderStatus === 'verified') {
      const delivery = await dispatchTelegramForVerifiedOrder(store, record);
      record.deliveredDirect = delivery.deliveredDirect;
      record.claimDeepLink = delivery.claimDeepLink;
      if (delivery.chatId) record.buyerChatId = delivery.chatId;
    }

    const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
    store.startupOrders = [record, ...orders];
    writeStore(store);

    res.json({
      ok: true,
      order: {
        ...record,
        deliveredKitText:
          orderStatus === 'verified' ? buildDeliveredTextForOrder(store, record) : undefined,
      },
      orders: store.startupOrders,
    });
  });

  app.post('/api/startup/admin/payment-config', async (req, res) => {
    const {
      password,
      adminGmail,
      imapEmail,
      imapAppPassword,
      webhookSecret,
      telegramBotToken,
      telegramBotUsername,
      telegramVaultChatId,
      telegramDefaultMsgIds,
      ownerChatId,
      broadcastChannels,
      customDeliveryPayload,
    } = req.body as {
      password?: string;
      adminGmail?: string;
      imapEmail?: string;
      imapAppPassword?: string;
      webhookSecret?: string;
      telegramBotToken?: string;
      telegramBotUsername?: string;
      telegramVaultChatId?: string;
      telegramDefaultMsgIds?: string;
      ownerChatId?: string;
      broadcastChannels?: string;
      customDeliveryPayload?: string;
      upiId?: string;
      startupPriceInr?: number;
    };

    if (!isOwnerAdminEmail(adminGmail)) {
      res.status(403).json({
        ok: false,
        error: 'Access Denied: Sirf owner Gmail hi settings update kar sakta hai.',
      });
      return;
    }
    const store = readStore();
    const expected = store.settings.masterPassword || 'admin123';
    if (typeof password !== 'string' || password.trim() !== expected) {
      res.status(401).json({ ok: false, error: 'Invalid admin password' });
      return;
    }

    if (typeof imapEmail === 'string') store.settings.imapEmail = imapEmail.trim();
    if (typeof imapAppPassword === 'string' && imapAppPassword.trim()) {
      store.settings.imapAppPassword = imapAppPassword.trim();
    }
    if (typeof webhookSecret === 'string' && webhookSecret.trim()) {
      store.settings.webhookSecret = webhookSecret.trim();
    }
    if (typeof telegramBotToken === 'string' && telegramBotToken.trim()) {
      store.settings.telegramBotToken = telegramBotToken.trim();
    }
    if (typeof telegramBotUsername === 'string') {
      store.settings.telegramBotUsername = telegramBotUsername.replace(/^@/, '').trim();
    }
    if (typeof telegramVaultChatId === 'string') {
      store.settings.telegramVaultChatId = telegramVaultChatId.trim();
    }
    if (typeof telegramDefaultMsgIds === 'string') {
      store.settings.telegramDefaultMsgIds = telegramDefaultMsgIds.trim();
    }
    if (typeof ownerChatId === 'string') {
      store.settings.ownerChatId = ownerChatId.trim();
    }
    if (typeof broadcastChannels === 'string') {
      store.settings.broadcastChannels = broadcastChannels.trim();
    }
    if (typeof customDeliveryPayload === 'string') {
      store.settings.customDeliveryPayload = customDeliveryPayload.trim();
    }
    if (typeof req.body?.upiId === 'string' && req.body.upiId.trim()) {
      store.settings.upiId = req.body.upiId.trim();
    }
    if (typeof req.body?.startupPriceInr === 'number' && req.body.startupPriceInr >= 200) {
      store.settings.startupPriceInr = Math.round(req.body.startupPriceInr);
    }

    let webhookConnected = false;
    let webhookUrl = store.settings.telegramBotWebhookUrl || '';
    let webhookError = '';
    const activeToken = (store.settings.telegramBotToken || '').trim();
    if (activeToken && activeToken.includes(':')) {
      // Auto-fetch botUsername from getMe BEFORE webhook registration so ?cfg= carries real username
      if (!store.settings.telegramBotUsername) {
        const me = await fetch(`https://api.telegram.org/bot${activeToken}/getMe`)
          .then((r) => r.json())
          .catch(() => null) as { ok?: boolean; result?: { username?: string } } | null;
        if (me?.ok && me.result?.username) {
          store.settings.telegramBotUsername = me.result.username;
        }
      }

      const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '');
      const protoHeader = String(req.headers['x-forwarded-proto'] || 'https');
      const wh = await registerTelegramWebhookForToken(activeToken, hostHeader, protoHeader, {
        botUsername: store.settings.telegramBotUsername,
        ownerChatId: store.settings.ownerChatId,
      });
      webhookConnected = wh.ok;
      if (wh.webhookUrl) webhookUrl = wh.webhookUrl;
      if (wh.ok && wh.webhookUrl) store.settings.telegramBotWebhookUrl = wh.webhookUrl;
      if (wh.error) webhookError = wh.error;
    }

    writeStore(store);
    res.json({
      ok: true,
      webhookConnected,
      webhookUrl,
      webhookError: webhookError || undefined,
      botUsername: store.settings.telegramBotUsername || '',
      ownerChatId: resolveOwnerTelegramChatId(store) || '',
      broadcastChannels: store.settings.broadcastChannels || '',
      knownChannels: Array.isArray(store.knownChannels) ? store.knownChannels : [],
    });
  });

  app.post('/api/startup/admin/broadcast-channels', async (req, res) => {
    const {
      password,
      adminGmail,
      channels,
      websiteUrl,
      customMessage,
      botToken,
    } = req.body as {
      password?: string;
      adminGmail?: string;
      channels?: string;
      websiteUrl?: string;
      customMessage?: string;
      botToken?: string;
    };

    if (!isOwnerAdminEmail(adminGmail)) {
      res.status(403).json({ ok: false, error: 'Owner Gmail only.' });
      return;
    }
    const store = readStore();
    const expected = store.settings.masterPassword || 'admin123';
    if (typeof password !== 'string' || password.trim() !== expected) {
      res.status(401).json({ ok: false, error: 'Invalid admin password' });
      return;
    }

    if (typeof botToken === 'string' && botToken.trim() && !store.settings.telegramBotToken) {
      store.settings.telegramBotToken = botToken.trim();
    }
    if (typeof channels === 'string') {
      store.settings.broadcastChannels = channels.trim();
    }

    const activeToken = (
      store.settings.telegramBotToken ||
      process.env.TELEGRAM_BOT_TOKEN ||
      ''
    ).trim();
    if (!activeToken || !activeToken.includes(':')) {
      writeStore(store);
      res.status(400).json({
        ok: false,
        error: 'Pehle Admin -> UPI & Saved Msg Setup me apna @BotFather Bot Token save karein.',
      });
      return;
    }

    const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '');
    const protoHeader = String(req.headers['x-forwarded-proto'] || 'https');
    const resolvedSiteUrl =
      (websiteUrl || '').trim() ||
      (hostHeader && !hostHeader.includes('localhost')
        ? `${protoHeader.split(',')[0].trim()}://${hostHeader.split(',')[0].trim()}`
        : 'https://blackxera-startup.vercel.app');

    const explicitChannels = typeof channels === 'string' ? parseChannelsList(channels) : [];
    const broadcastResult = await broadcastWebsiteToChannels(store, {
      websiteUrl: resolvedSiteUrl,
      customMessage,
      explicitChannels,
    });
    writeStore(store);

    res.json({
      ok: true,
      ...broadcastResult,
      broadcastChannels: store.settings.broadcastChannels || '',
      knownChannels: Array.isArray(store.knownChannels) ? store.knownChannels : [],
    });
  });

  app.post('/api/startup/admin/test-owner-bot', async (req, res) => {
    const { password, adminGmail } = req.body as {
      password?: string;
      adminGmail?: string;
    };
    if (!isOwnerAdminEmail(adminGmail)) {
      res.status(403).json({ ok: false, error: 'Owner only' });
      return;
    }
    const store = readStore();
    const expected = store.settings.masterPassword || 'admin123';
    if (typeof password !== 'string' || password.trim() !== expected) {
      res.status(401).json({ ok: false, error: 'Invalid admin password' });
      return;
    }
    const sampleOrder: StartupPurchaseRecord = {
      orderId: `ST-TEST1`,
      buyerName: 'Test Client',
      buyerGmail: 'testclient@gmail.com',
      buyerTelegram: '@testclient',
      appFocus: 'All-In-One Pack + 6 Bots + Panels',
      utr: '123456789012',
      amountInr: getLiveCatalogItemPrice(store, 'bundle:all-in-one'),
      status: 'pending',
      deliveredDirect: false,
      createdAt: new Date().toLocaleString('en-IN'),
      timestamp: Date.now(),
    };
    const r = await notifyOwnerPendingPaymentInTelegram(store, sampleOrder);
    res.json({ ok: r.sent, error: r.error, ownerChatId: resolveOwnerTelegramChatId(store) || '' });
  });

  app.post('/api/startup/admin/order-status', async (req, res) => {
    const { password, adminGmail, orderId, status } = req.body as {
      password?: string;
      adminGmail?: string;
      orderId?: string;
      status?: 'verified' | 'pending' | 'revoked';
    };
    if (!isOwnerAdminEmail(adminGmail)) {
      res.status(403).json({
        ok: false,
        error: 'Access Denied: Sirf owner Gmail hi orders approve kar sakta hai.',
      });
      return;
    }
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
    const updatedOrders: StartupPurchaseRecord[] = [];

    for (const o of orders) {
      if (o.orderId === orderId) {
        const next: StartupPurchaseRecord = {
          ...o,
          status,
          verifiedBy: status === 'verified' ? 'admin' : 'none',
          verificationNote:
            status === 'verified'
              ? 'Payment confirmed & approved by Admin.'
              : status === 'revoked'
              ? 'Order revoked by Admin (payment not received).'
              : 'Waiting for payment verification.',
        };
        if (status === 'verified') {
          const delivery = await dispatchTelegramForVerifiedOrder(store, next);
          next.deliveredDirect = delivery.deliveredDirect;
          next.claimDeepLink = delivery.claimDeepLink;
        }
        updatedOrders.push(next);
      } else {
        updatedOrders.push(o);
      }
    }

    store.startupOrders = updatedOrders;
    writeStore(store);
    res.json({ ok: true, orders: store.startupOrders });
  });
}
