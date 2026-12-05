import express, { Express } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ImapFlow } from 'imapflow';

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
  buyerGmail: string;
  buyerTelegram: string;
  buyerChatId?: string;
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
  paymentAlerts?: PaymentAlertRecord[];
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
  paymentAlerts: [],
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
    telegramBotUsername: process.env.TELEGRAM_BOT_USERNAME || '',
    telegramVaultChatId: process.env.TELEGRAM_VAULT_CHAT_ID || '-100',
    telegramDefaultMsgIds: process.env.TELEGRAM_DEFAULT_MSG_IDS || '2,3,4',
    telegramBotWebhookUrl: '',
    ownerChatId: process.env.OWNER_CHAT_ID || '',
    broadcastChannels: process.env.TELEGRAM_BROADCAST_CHANNELS || '',
    customDeliveryPayload: '',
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
  caption: string;
  code: string;
}[] = [
  {
    filename: 'blackxera_tg_account_selling_bot.py',
    caption: 'BlackX Era — TG Account Selling Bot (pip install pyTelegramBotAPI)',
    code: `# BlackX Era — TG Account Selling Bot (TData / Session + JSON)
# Install: pip install pyTelegramBotAPI
import os, glob, shutil, sqlite3, telebot
from telebot import types

BOT_TOKEN = "YOUR_BOT_TOKEN"
OWNER_ID = 123456789
UPI_ID = "sihagchoudhary1@fam"
PRICE_INR = 120
STOCK_DIR, SOLD_DIR = "tg_stock", "tg_sold"
os.makedirs(STOCK_DIR, exist_ok=True); os.makedirs(SOLD_DIR, exist_ok=True)
bot = telebot.TeleBot(BOT_TOKEN)
db = sqlite3.connect("blackxera_tg_shop.db", check_same_thread=False)
db.execute("CREATE TABLE IF NOT EXISTS orders (order_id TEXT PRIMARY KEY, user_id INT, utr TEXT UNIQUE, status TEXT)")
db.commit()

def get_stock(): return sorted(glob.glob(os.path.join(STOCK_DIR, "*.zip")))

@bot.message_handler(commands=["start"])
def start_cmd(m):
    kb = types.InlineKeyboardMarkup()
    kb.add(types.InlineKeyboardButton(f"Buy TG Account (₹{PRICE_INR}) · Stock: {len(get_stock())}", callback_data="buy_tg"))
    bot.send_message(m.chat.id, f"BlackX Era — Aged TG Accounts\\nStock: {len(get_stock())} | Price: ₹{PRICE_INR}", reply_markup=kb)

@bot.message_handler(content_types=["document"])
def save_zip(m):
    if m.from_user.id != OWNER_ID: return
    fn = m.document.file_name or f"tg_{m.message_id}.zip"
    if not fn.lower().endswith(".zip"): return
    raw = bot.download_file(bot.get_file(m.document.file_id).file_path)
    open(os.path.join(STOCK_DIR, fn), "wb").write(raw)
    bot.reply_to(m, f"Added {fn} (Stock: {len(get_stock())})")

@bot.callback_query_handler(func=lambda c: c.data == "buy_tg")
def ask_pay(c):
    if not get_stock(): return bot.answer_callback_query(c.id, "Stock empty!", show_alert=True)
    bot.send_message(c.message.chat.id, f"Pay ₹{PRICE_INR} to {UPI_ID} & send 12-digit UTR:")

@bot.message_handler(func=lambda m: m.text and m.text.strip().isdigit() and len(m.text.strip()) == 12)
def sub_utr(m):
    utr, oid = m.text.strip(), f"BXTG-{m.message_id}"
    try:
        db.execute("INSERT INTO orders VALUES (?, ?, ?, 'pending')", (oid, m.from_user.id, utr)); db.commit()
    except sqlite3.IntegrityError:
        return bot.reply_to(m, "Duplicate UTR.")
    kb = types.InlineKeyboardMarkup()
    kb.add(types.InlineKeyboardButton("Approve", callback_data=f"app:{oid}"), types.InlineKeyboardButton("Reject", callback_data=f"rej:{oid}"))
    bot.send_message(OWNER_ID, f"New Order {oid}\\nUser: {m.from_user.id}\\nUTR: {utr}", reply_markup=kb)
    bot.reply_to(m, "UTR submitted! Waiting Owner approval.")

@bot.callback_query_handler(func=lambda c: c.data.startswith(("app:", "rej:")))
def dec(c):
    if c.from_user.id != OWNER_ID: return
    act, oid = c.data.split(":", 1)
    row = db.execute("SELECT user_id, utr FROM orders WHERE order_id=?", (oid,)).fetchone()
    if not row: return
    uid, utr = row
    if act == "rej":
        db.execute("UPDATE orders SET status='rejected' WHERE order_id=?", (oid,)); db.commit()
        return bot.send_message(uid, f"Order {oid} rejected (UTR {utr}).")
    files = get_stock()
    if not files: return bot.answer_callback_query(c.id, "Stock empty!", show_alert=True)
    with open(files[0], "rb") as f: bot.send_document(uid, f, caption=f"Approved {oid}! Change 2FA immediately.")
    shutil.move(files[0], os.path.join(SOLD_DIR, os.path.basename(files[0])))
    db.execute("UPDATE orders SET status='verified' WHERE order_id=?", (oid,)); db.commit()

bot.infinity_polling()
`,
  },
  {
    filename: 'blackxera_whatsapp_otp_selling_bot.py',
    caption: 'BlackX Era — WhatsApp OTP Selling Bot (pip install pyTelegramBotAPI requests)',
    code: `# BlackX Era — WhatsApp & All-App OTP Selling Bot
# Install: pip install pyTelegramBotAPI requests
import time, threading, requests, sqlite3, telebot
from telebot import types

BOT_TOKEN = "YOUR_BOT_TOKEN"
OWNER_ID = 123456789
OTP_API_KEY = "YOUR_SMS_ACTIVATE_API_KEY"
OTP_API_BASE = "https://api.sms-activate.io/stubs/handler_api.php"
SERVICES = {"wa": ("WhatsApp (+91)", 22, 45), "tg": ("Telegram", 22, 55), "ig": ("Instagram", 22, 25), "go": ("Gmail", 22, 30)}

bot = telebot.TeleBot(BOT_TOKEN)
db = sqlite3.connect("blackxera_otp.db", check_same_thread=False)
db.execute("CREATE TABLE IF NOT EXISTS w (uid INT PRIMARY KEY, bal INT DEFAULT 0)"); db.commit()

def bal(u):
    r = db.execute("SELECT bal FROM w WHERE uid=?", (u,)).fetchone()
    if not r: db.execute("INSERT INTO w VALUES (?, 0)", (u,)); db.commit(); return 0
    return r[0]

def add_bal(u, a):
    db.execute("UPDATE w SET bal=? WHERE uid=?", (bal(u) + a, u)); db.commit()

@bot.message_handler(commands=["start"])
def start(m):
    kb = types.InlineKeyboardMarkup()
    for k, (n, _, p) in SERVICES.items(): kb.add(types.InlineKeyboardButton(f"{n} - ₹{p}", callback_data=f"num:{k}"))
    bot.send_message(m.chat.id, f"BlackX Era OTP Store | Balance: ₹{bal(m.from_user.id)}", reply_markup=kb)

@bot.message_handler(commands=["addbal"])
def ab(m):
    if m.from_user.id == OWNER_ID:
        _, u, a = m.text.split(); add_bal(int(u), int(a)); bot.reply_to(m, f"Added ₹{a} to {u}")

@bot.callback_query_handler(func=lambda c: c.data.startswith("num:"))
def bn(c):
    s = c.data.split(":")[1]; lbl, cty, pr = SERVICES[s]; u = c.from_user.id
    if bal(u) < pr: return bot.answer_callback_query(c.id, "Low balance!", show_alert=True)
    r = requests.get(OTP_API_BASE, params={"api_key": OTP_API_KEY, "action": "getNumber", "service": s, "country": cty}, timeout=12).text
    if not r.startswith("ACCESS_NUMBER:"): return bot.answer_callback_query(c.id, r, show_alert=True)
    _, aid, ph = r.split(":"); add_bal(u, -pr)
    msg = bot.send_message(c.message.chat.id, f"{lbl}\\nNumber: +{ph}\\nWaiting OTP...")
    def poll():
        for _ in range(36):
            time.sleep(5)
            st = requests.get(OTP_API_BASE, params={"api_key": OTP_API_KEY, "action": "getStatus", "id": aid}, timeout=10).text
            if st.startswith("STATUS_OK:"):
                return bot.edit_message_text(f"+{ph}\\nOTP: {st.split(':',1)[1]}", c.message.chat.id, msg.message_id)
        requests.get(OTP_API_BASE, params={"api_key": OTP_API_KEY, "action": "setStatus", "status": 8, "id": aid}, timeout=10)
        add_bal(u, pr); bot.edit_message_text(f"Timeout refunded ₹{pr}", c.message.chat.id, msg.message_id)
    threading.Thread(target=poll, daemon=True).start()

bot.infinity_polling()
`,
  },
  {
    filename: 'blackxera_voting_contest_bot.py',
    caption: 'BlackX Era — Voting & Giveaway Bot (pip install pyTelegramBotAPI)',
    code: `# BlackX Era — Channel Growth Voting & Contest Bot
# Install: pip install pyTelegramBotAPI
import sqlite3, telebot
from telebot import types

BOT_TOKEN = "YOUR_BOT_TOKEN"
REQUIRED_CHANNEL = "@YOUR_CHANNEL"
bot = telebot.TeleBot(BOT_TOKEN)
db = sqlite3.connect("blackxera_votes.db", check_same_thread=False)
db.execute("CREATE TABLE IF NOT EXISTS c (uid INT PRIMARY KEY, name TEXT, votes INT DEFAULT 0)")
db.execute("CREATE TABLE IF NOT EXISTS v (voter INT PRIMARY KEY, target INT)"); db.commit()

def joined(u):
    try: return bot.get_chat_member(REQUIRED_CHANNEL, u).status in ("member", "administrator", "creator")
    except: return False

@bot.message_handler(commands=["start"])
def st(m):
    arg = m.text.replace("/start", "").strip()
    if arg.startswith("v_"):
        cid = int(arg[2:]); r = db.execute("SELECT name, votes FROM c WHERE uid=?", (cid,)).fetchone()
        if r:
            kb = types.InlineKeyboardMarkup(); kb.add(types.InlineKeyboardButton(f"Vote ({r[1]})", callback_data=f"vote:{cid}"))
            return bot.send_message(m.chat.id, f"Vote for {r[0]} (Join {REQUIRED_CHANNEL})", reply_markup=kb)
    kb = types.InlineKeyboardMarkup(); kb.add(types.InlineKeyboardButton("Participate", callback_data="join"))
    bot.send_message(m.chat.id, f"BlackX Era Voting Contest ({REQUIRED_CHANNEL})", reply_markup=kb)

@bot.callback_query_handler(func=lambda c: c.data == "join")
def jc(c):
    if not joined(c.from_user.id): return bot.answer_callback_query(c.id, f"Join {REQUIRED_CHANNEL} first!", show_alert=True)
    db.execute("INSERT OR IGNORE INTO c VALUES (?, ?, 0)", (c.from_user.id, c.from_user.first_name or "User")); db.commit()
    bot.send_message(c.message.chat.id, f"Your Vote Link: https://t.me/{bot.get_me().username}?start=v_{c.from_user.id}")

@bot.callback_query_handler(func=lambda c: c.data.startswith("vote:"))
def cv(c):
    if not joined(c.from_user.id): return bot.answer_callback_query(c.id, f"Join {REQUIRED_CHANNEL} first!", show_alert=True)
    if db.execute("SELECT 1 FROM v WHERE voter=?", (c.from_user.id,)).fetchone():
        return bot.answer_callback_query(c.id, "Already voted!", show_alert=True)
    cid = int(c.data.split(":")[1])
    db.execute("INSERT INTO v VALUES (?, ?)", (c.from_user.id, cid))
    db.execute("UPDATE c SET votes=votes+1 WHERE uid=?", (cid,)); db.commit()
    nv = db.execute("SELECT votes FROM c WHERE uid=?", (cid,)).fetchone()[0]
    kb = types.InlineKeyboardMarkup(); kb.add(types.InlineKeyboardButton(f"Vote ({nv})", callback_data=f"vote:{cid}"))
    bot.edit_message_reply_markup(c.message.chat.id, c.message.message_id, reply_markup=kb)

bot.infinity_polling()
`,
  },
  {
    filename: 'blackxera_smm_reseller_bot.py',
    caption: 'BlackX Era — SMM Reseller Bot (pip install pyTelegramBotAPI requests)',
    code: `# BlackX Era — SMM Reseller Bot
# Install: pip install pyTelegramBotAPI requests
import requests, sqlite3, telebot
from telebot import types

BOT_TOKEN = "YOUR_BOT_TOKEN"
OWNER_ID = 123456789
SMM_API_URL = "https://justanotherpanel.com/api/v2"
SMM_API_KEY = "YOUR_PANEL_API_KEY"
CATALOG = {"tg": ("TG Members (1K)", 1042, 1000, 90), "ig": ("IG Followers (1K)", 2110, 1000, 75)}

bot = telebot.TeleBot(BOT_TOKEN)
db = sqlite3.connect("blackxera_smm.db", check_same_thread=False)
db.execute("CREATE TABLE IF NOT EXISTS u (uid INT PRIMARY KEY, bal INT DEFAULT 0)"); db.commit()
pending = {}

def bal(u):
    r = db.execute("SELECT bal FROM u WHERE uid=?", (u,)).fetchone()
    if not r: db.execute("INSERT INTO u VALUES (?, 0)", (u,)); db.commit(); return 0
    return r[0]

@bot.message_handler(commands=["start"])
def s(m):
    kb = types.InlineKeyboardMarkup()
    for k, (t, _, _, p) in CATALOG.items(): kb.add(types.InlineKeyboardButton(f"{t} - ₹{p}", callback_data=f"o:{k}"))
    bot.send_message(m.chat.id, f"BlackX Era SMM Bot | Wallet: ₹{bal(m.from_user.id)}", reply_markup=kb)

@bot.message_handler(commands=["addbal"])
def ab(m):
    if m.from_user.id == OWNER_ID:
        _, u, a = m.text.split(); db.execute("UPDATE u SET bal=? WHERE uid=?", (bal(int(u)) + int(a), int(u))); db.commit()

@bot.callback_query_handler(func=lambda c: c.data.startswith("o:"))
def ask(c):
    k = c.data.split(":")[1]; t, _, _, p = CATALOG[k]
    if bal(c.from_user.id) < p: return bot.answer_callback_query(c.id, "Low balance!", show_alert=True)
    pending[c.from_user.id] = k; bot.send_message(c.message.chat.id, f"Send link for {t}:")

@bot.message_handler(func=lambda m: m.from_user.id in pending)
def place(m):
    k = pending.pop(m.from_user.id); _, sid, q, p = CATALOG[k]
    res = requests.post(SMM_API_URL, data={"key": SMM_API_KEY, "action": "add", "service": sid, "link": m.text.strip(), "quantity": q}, timeout=15).json()
    if res.get("order"):
        db.execute("UPDATE u SET bal=? WHERE uid=?", (bal(m.from_user.id) - p, m.from_user.id)); db.commit()
        bot.reply_to(m, f"Order ID: {res['order']}")
    else: bot.reply_to(m, f"Error: {res.get('error')}")

bot.infinity_polling()
`,
  },
  {
    filename: 'blackxera_vip_channel_access_bot.py',
    caption: 'BlackX Era — VIP Channel Access Bot (pip install pyTelegramBotAPI)',
    code: `# BlackX Era — VIP Private Channel Single-Use Access Bot
# Install: pip install pyTelegramBotAPI
import telebot
from telebot import types

BOT_TOKEN = "YOUR_BOT_TOKEN"
OWNER_ID = 123456789
VIP_CHANNEL_ID = -1001234567890
UPI_ID = "sihagchoudhary1@fam"
bot = telebot.TeleBot(BOT_TOKEN)

@bot.message_handler(commands=["start"])
def w(m): bot.send_message(m.chat.id, f"BlackX Era VIP Access (₹200)\\nPay to {UPI_ID} & send 12-digit UTR:")

@bot.message_handler(func=lambda m: m.text and m.text.strip().isdigit() and len(m.text.strip()) == 12)
def u(m):
    kb = types.InlineKeyboardMarkup()
    kb.add(types.InlineKeyboardButton("Approve 1-Time Link", callback_data=f"vip:{m.from_user.id}"))
    bot.send_message(OWNER_ID, f"VIP Request {m.from_user.id} | UTR: {m.text.strip()}", reply_markup=kb)
    bot.reply_to(m, "Sent to Owner for approval.")

@bot.callback_query_handler(func=lambda c: c.data.startswith("vip:"))
def g(c):
    if c.from_user.id != OWNER_ID: return
    uid = int(c.data.split(":")[1])
    inv = bot.create_chat_invite_link(VIP_CHANNEL_ID, member_limit=1, name=f"BlackXEra_{uid}")
    bot.send_message(uid, f"Approved! Single-Use VIP Link: {inv.invite_link}")
    bot.edit_message_text("Sent 1-time invite!", c.message.chat.id, c.message.message_id)

bot.infinity_polling()
`,
  },
  {
    filename: 'blackxera_saved_messages_deliverer_bot.py',
    caption: 'BlackX Era — Saved Messages Deliverer Bot (pip install telethon requests)',
    code: `# BlackX Era — Saved Messages Deliverer Bot
# Install: pip install telethon requests
import time, requests
from telethon.sync import TelegramClient

API_ID = 12345678
API_HASH = "YOUR_API_HASH"
STORE_URL = "https://blackxera-startup.vercel.app"

with TelegramClient("blackxera_owner_saved", API_ID, API_HASH) as client:
    while True:
        try:
            for o in requests.get(f"{STORE_URL}/api/telegram/pending-orders", timeout=10).json().get("orders", []):
                buyer = o.get("buyerTarget")
                ids = [int(x) for x in o.get("messageIds", []) if str(x).isdigit()]
                if buyer and ids:
                    client.forward_messages(buyer, ids, "me")
                    requests.post(f"{STORE_URL}/api/telegram/ack-order", json={"orderId": o["orderId"]}, timeout=10)
        except Exception as e:
            print("Error:", e)
        time.sleep(5)
`,
  },
];

async function sendTelegramBotScriptFiles(token: string, chatId: string): Promise<void> {
  if (!token || !chatId) return;
  await Promise.all(
    BLACKXERA_DELIVERABLE_PY_SCRIPTS.map(async (item) => {
      try {
        const form = new FormData();
        form.set('chat_id', chatId);
        form.set('caption', item.caption);
        form.set('document', new Blob([item.code], { type: 'text/x-python' }), item.filename);
        await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
          method: 'POST',
          body: form,
        }).catch(() => undefined);
      } catch {
        // ignore single file failure
      }
    })
  );
}

function getWebhookCfgSecretKey(): Buffer {
  const rawSecret =
    process.env.WEBHOOK_CFG_SECRET ||
    process.env.ADMIN_PASSWORD ||
    'blackxera-stateless-webhook-v1-2026';
  return crypto.createHash('sha256').update(rawSecret).digest();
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
  const defaultPromo = [
    `🚀 ${store.settings.brandName || 'BlackXera Startup'} — Live Portal`,
    ``,
    `Only ₹200 me apna complete digital selling startup start karein:`,
    `- Wholesale Real & Cheap Panels (SMM, OTP, Lolzteam-style LZT/HStock/DarkStore TG Accounts)`,
    `- All 6 BlackX Era Ready Python Bots (.py Files Included)`,
    `- Payment Approve hote hi Bot directly DM me saari files & links bhej deta hai`,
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
                  text: '🚀 Open BlackXera Startup (₹200 Kit)',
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

  const fullKitText = buildTelegramFullKitText(store, order);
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
      await sendTelegramBotScriptFiles(cleanToken, resolvedChatId);
      // 1) Copy configured Vault Channel messages (if configured)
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
      // 2) Copy any files/messages the Owner directly forwarded/uploaded to the Bot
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

    // 1) Handle Owner Inline Button Approvals (✅ Approve / ❌ Reject) directly inside Telegram
    if (update.callback_query) {
      const cq = update.callback_query;
      const cqChatId = String(cq.message?.chat.id || cq.from.id);
      const cqUser = (cq.from.username || '').trim();

      if (!isOwnerTelegramUser(cqChatId, cqUser)) {
        await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            callback_query_id: cq.id,
            text: 'Access Denied: Sirf Owner hi payment approve kar sakta hai.',
            show_alert: true,
          }),
        }).catch(() => undefined);
        res.json({ ok: true });
        return;
      }

      if (!store.settings.ownerChatId) {
        store.settings.ownerChatId = cqChatId;
      }

      const dataStr = (cq.data || '').trim();
      const [action, targetOrderId] = dataStr.split(':');
      if ((action === 'approve' || action === 'revoke') && targetOrderId) {
        const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
        let orderObj = orders.find((o) => o.orderId === targetOrderId);

        // Cold-container resilience: rebuild minimal order context from the Owner alert message if needed
        if (!orderObj && cq.message?.text) {
          const msgTxt = cq.message.text;
          const grab = (key: string) =>
            msgTxt.match(new RegExp(`^${key}:\\s*(.+)$`, 'mi'))?.[1]?.trim() || '';
          const parsedChatId = grab('BuyerChatID');
          orderObj = {
            orderId: targetOrderId,
            buyerName: grab('Buyer') || 'Client',
            buyerGmail: grab('Gmail') || 'buyer@gmail.com',
            buyerTelegram: grab('BuyerTG') || '',
            buyerChatId: /^-?\d+$/.test(parsedChatId) ? parsedChatId : undefined,
            appFocus: grab('App') || 'Complete 8-App Kit',
            utr: grab('UTR') || '',
            amountInr: Number(grab('Amount').replace(/[^\d.]/g, '')) || 200,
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

          await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              callback_query_id: cq.id,
              text:
                nextStatus === 'verified'
                  ? deliveryRes.deliveredDirect
                    ? 'Approved! Client ko full kit + 6 .py bots bhej diye gaye.'
                    : 'Approved! Client /start dabate hi bot full kit + .py bots bhej dega.'
                  : 'Order rejected.',
            }),
          }).catch(() => undefined);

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

    // Owner controls & automatic Owner Chat ID capture + direct Bot Vault + Channel Poster
    if (isOwnerSender) {
      store.settings.ownerChatId = chatId;

      if (text.toLowerCase().startsWith('/clearvault')) {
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

      if (text.toLowerCase().startsWith('/addchannel')) {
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

      if (
        text.toLowerCase().startsWith('/postchannels') ||
        text.toLowerCase().startsWith('/postwebsite')
      ) {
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
        text.toLowerCase().startsWith('/vault') ||
        text.toLowerCase().startsWith('/owner') ||
        text.toLowerCase() === '/start'
      ) {
        const items = Array.isArray(store.telegramVaultItems) ? store.telegramVaultItems : [];
        const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
        const knownChCount = Array.isArray(store.knownChannels) ? store.knownChannels.length : 0;
        const savedChCount = parseChannelsList(store.settings.broadcastChannels || '').length;
        const verifiedCount = orders.filter((o) => o.status === 'verified').length;
        const pendingOrders = orders.filter((o) => o.status === 'pending');
        writeStore(store);
        await sendTelegramLongText(
          token,
          chatId,
          `Owner Bot Connected (Chat ID: ${chatId})!\n- Vault Files Saved: ${items.length}\n- Connected Channels: ${knownChCount + savedChCount}\n- Pending Approvals: ${pendingOrders.length}\n- Verified Buyers: ${verifiedCount}\n\nCommands:\n/pending — Pending approvals\n/addchannel @ch1 @ch2 — Save channels\n/postchannels — Post website to all channels\n/vault · /clearvault — Manage extra vault files\n\nKoi bhi PDF/ZIP/Message seedha Bot ko forward karenge to wo verified buyers ko auto-send hoga.`
        );
        res.json({ ok: true });
        return;
      }

      if (text.toLowerCase().startsWith('/pending')) {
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

    if (text.toLowerCase().startsWith('/myid')) {
      writeStore(store);
      await sendTelegramLongText(
        token,
        chatId,
        `Your Telegram Chat ID: ${chatId}\nUsername: ${username ? '@' + username : 'Not set'}`
      );
      res.json({ ok: true });
      return;
    }

    // Handle /start, /start login_<userId>, or /start <ORDER_ID>
    const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
    const users = Array.isArray(store.startupUsers) ? store.startupUsers : [];
    const startArg = text.toLowerCase().startsWith('/start')
      ? text.replace(/^\/start\s*/i, '').trim()
      : '';

    // If user clicked Bot activation right after web login (/start login_usr-...)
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
    if (!matchedOrder) {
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

    if (matchedOrder) {
      matchedOrder.buyerChatId = chatId;
      if (matchedOrder.status === 'verified') {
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
        await sendTelegramLongText(
          token,
          chatId,
          `Order ${matchedOrder.orderId} (₹${matchedOrder.amountInr}) Connect Ho Gaya Hai!\n\nAbhi Owner verification pending me hai. Jaise hi Owner Bot me Approve dabayenge, saare panel links, basic guides aur files seedha yahan bhej diye jayenge.`
        );
        res.json({ ok: true });
        return;
      }

      writeStore(store);
      await sendTelegramLongText(
        token,
        chatId,
        `Order ${matchedOrder.orderId} approve nahi hua (${matchedOrder.verificationNote || 'Payment not verified'}). Help ke liye ${store.settings.ownerHandle} par message karein.`
      );
      res.json({ ok: true });
      return;
    }

    writeStore(store);
    await sendTelegramLongText(
      token,
      chatId,
      linkedUser
        ? `${store.settings.brandName} Bot Active Ho Gaya!\n\nWelcome ${linkedUser.name} (${linkedUser.gmail})! Aapka web login Telegram Bot se connect ho chuka hai. Website par ₹200 payment approve hote hi saare startup panel links aur files seedha yahan aayenge.`
        : `${store.settings.brandName} Bot Connected!\n\nAapka Telegram (${username ? '@' + username : chatId}) website se connect ho chuka hai.\nWebsite par ₹200 pay karke Owner approve karte hi saare real saste panel links, basic setup guides aur files turant yahi bheje jayenge.`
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
    writeStore(store);

    const allOrders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
    const userOrders = allOrders
      .filter((o) => o.buyerGmail === cleanGmail)
      .map((o) => ({
        ...o,
        deliveredKitText:
          o.status === 'verified' ? buildTelegramFullKitText(store, o) : undefined,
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
      ''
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
    const cleanGmail = (body.buyerGmail || '').trim().toLowerCase();
    const cleanUtr = (body.utr || '').replace(/\s+/g, '');
    const cleanTg = (body.buyerTelegram || '').trim();
    const amountInr = Number(body.amountInr) || 200;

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

    const store = readStore();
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
      appFocus: (body.appFocus || 'Complete 8-App Kit').trim(),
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
          ? buildTelegramFullKitText(store, record)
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
            ? buildTelegramFullKitText(store, target)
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

    store.startupOrders = orders;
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
    }));
    const orders = Array.isArray(store.startupOrders) ? store.startupOrders : [];
    const alerts = Array.isArray(store.paymentAlerts) ? store.paymentAlerts : [];

    res.json({
      ok: true,
      users,
      orders,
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
      },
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
      appFocus: 'Complete 8-App Kit',
      utr: '123456789012',
      amountInr: 200,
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
