import { STARTUP_BOT_SCRIPTS_CATALOG } from './startupBotCodesCatalog';

export type MarketplaceItemCategory = 'bundle' | 'bot' | 'panel' | 'website';

export interface MarketplaceCatalogItem {
  id: string;
  category: MarketplaceItemCategory;
  title: string;
  shortTag: string;
  description: string;
  defaultPriceInr: number;
  deliverableFilename?: string;
  highlights: string[];
  /** Only shown to Owner Admin or Verified Buyers who bought this item or the Full Bundle */
  unlockedDetails: string;
  /** Runnable source code / HTML template delivered upon purchase for bots & websites */
  unlockedCode?: string;
}

const WEBSITE_SMM_SOURCE = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>BlackX Era — SMM & Members Store</title>
  <style>
    body{margin:0;font-family:system-ui,-apple-system,sans-serif;background:#090b10;color:#f4f4f5;padding:24px}
    .wrap{max-width:680px;margin:0 auto;background:#11151f;border:1px solid #242b3d;border-radius:16px;padding:24px}
    h1{margin:0 0 6px;font-size:22px;color:#34d399}
    p{color:#a1a1aa;font-size:14px;line-height:1.5}
    label{display:block;font-size:12px;color:#d4d4d8;margin:14px 0 6px}
    input,select{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:10px;border:1px solid #2e364a;background:#090b10;color:#fff;font-size:14px}
    button{margin-top:16px;width:100%;padding:13px;border:0;border-radius:10px;background:#10b981;color:#04120c;font-weight:700;font-size:15px;cursor:pointer}
    .out{margin-top:14px;padding:12px;border-radius:10px;background:#090b10;border:1px solid #1f2937;font-size:13px;display:none}
  </style>
</head>
<body>
  <div class="wrap">
    <h1>BlackX Era — Wholesale SMM Order Store</h1>
    <p>Apna service select karein, target link aur quantity dalein, aur UPI par pay karke 12-digit UTR submit karein.</p>
    <label>Service</label>
    <select id="svc">
      <option value="85">Telegram Non-Drop Members — ₹85 / 1,000</option>
      <option value="65">Instagram HQ Refill Followers — ₹65 / 1,000</option>
      <option value="95">YouTube Watch Hours / Views — ₹95 / 1,000</option>
    </select>
    <label>Channel / Profile Link</label>
    <input id="link" placeholder="https://t.me/yourchannel" />
    <label>Quantity</label>
    <input id="qty" type="number" value="1000" min="100" step="100" />
    <label>Your UPI UTR (12 digits after paying to siha...fam)</label>
    <input id="utr" placeholder="432198765432" maxlength="12" />
    <button onclick="submitOrder()">Confirm Order via Telegram Bot</button>
    <div id="out" class="out"></div>
  </div>
  <script>
    const BOT_USERNAME = "BlackXeraDeliveryBot"; // Apna Bot Username dalein
    function submitOrder(){
      const rate = Number(document.getElementById("svc").value);
      const qty = Number(document.getElementById("qty").value || 1000);
      const link = document.getElementById("link").value.trim();
      const utr = document.getElementById("utr").value.trim();
      const box = document.getElementById("out");
      box.style.display = "block";
      if(!link || !/^\\d{12}$/.test(utr)){
        box.style.color = "#f87171";
        box.innerHTML = "Valid target link aur 12-digit numeric UPI UTR dalein.";
        return;
      }
      box.style.color = "#d4d4d8";
      const total = Math.round((qty / 1000) * rate);
      const botUrl = "https://t.me/" + BOT_USERNAME + "?start=" + encodeURIComponent(utr);
      box.innerHTML = "Order Total: ₹" + total + " | UTR: " + utr + "<br/><a href=\\"" + botUrl + "\\" target=\\"_blank\\" style=\\"color:#34d399;font-weight:700;display:inline-block;margin-top:8px\\">Open @" + BOT_USERNAME + " for Approval</a>";
    }
  </script>
</body>
</html>`;

const WEBSITE_TG_SHOP_SOURCE = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>BlackX Era — Aged TG & OTP Session Shop</title>
  <style>
    body{margin:0;font-family:system-ui,sans-serif;background:#080a0f;color:#f4f4f5;padding:24px}
    .grid{max-width:860px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
    .card{background:#11151d;border:1px solid #262d3d;border-radius:14px;padding:18px;display:flex;flex-direction:column;justify-content:space-between}
    .price{font-size:20px;font-weight:800;color:#34d399;margin:8px 0}
    .btn{display:block;text-align:center;padding:10px;border-radius:10px;background:#10b981;color:#03150e;font-weight:700;text-decoration:none;margin-top:12px}
  </style>
</head>
<body>
  <div style="max-width:860px;margin:0 auto 20px">
    <h1 style="margin:0;font-size:24px">BlackX Era — Digital Account & Session Shop</h1>
    <p style="color:#a1a1aa;font-size:14px">Instant TData / .session + 2FA ZIP delivery directly via @BlackXeraDeliveryBot</p>
  </div>
  <div class="grid">
    <div class="card">
      <div><strong>Aged TG Account (TData + 2FA)</strong><p style="color:#9ca3af;font-size:13px">2-6 month aged, SpamBot clean, desktop + mobile ready.</p></div>
      <div><div class="price">₹120</div><a class="btn" href="https://t.me/BlackXeraDeliveryBot?start=buy_tg">Buy via Bot</a></div>
    </div>
    <div class="card">
      <div><strong>WhatsApp Fresh +91 / +62 OTP</strong><p style="color:#9ca3af;font-size:13px">Live OTP code + auto-refund if SMS fails.</p></div>
      <div><div class="price">₹45</div><a class="btn" href="https://t.me/BlackXeraDeliveryBot?start=buy_wa">Buy via Bot</a></div>
    </div>
    <div class="card">
      <div><strong>Complete Panel + 6 Bot Kit</strong><p style="color:#9ca3af;font-size:13px">All 6 BlackX Era Python scripts + Lolzteam cheap panels.</p></div>
      <div><div class="price">₹200</div><a class="btn" href="https://t.me/BlackXeraDeliveryBot?start=bundle">Unlock Full Kit</a></div>
    </div>
  </div>
</body>
</html>`;

const WEBSITE_FULL_APP_GUIDE = `BLACKX ERA FULL STOREFRONT WEBSITE PACK (React + Express + Vercel Serverless)
==========================================================================
1. Includes complete storefront + Live Telegram Bot interactive UI + Owner Admin Console.
2. Features built-in:
   - Single-item & bundle UPI QR checkout (auto 12-digit UTR check + Owner Telegram Approve button)
   - Gmail Auth + Order Sync across devices
   - Admin Panel: Change Item Prices, Add/Broadcast Channels, Add Manual Orders, Edit Bot Vault
   - 24/7 Encrypted Stateless Telegram Webhook (never drops on Vercel cold starts)
3. Quick Deploy Steps:
   - Push folder to GitHub -> Import repo in Vercel -> Set Env Vars (ADMIN_PASSWORD, TELEGRAM_BOT_TOKEN, OWNER_UPI_ID) -> Live in 30 seconds!
4. Need custom domain or clone ZIP assistance? DM @DEVELOPERxEra on Telegram.`;

export const PANEL_CATALOG_ITEMS: MarketplaceCatalogItem[] = [
  {
    id: 'panel:lzt-market',
    category: 'panel',
    title: 'Lolzteam (LZT.Market) + Escrow Setup',
    shortTag: 'TG TData & Session · $1-$5 Top-Up · Escrow',
    defaultPriceInr: 299,
    description:
      'Duniya ka sabse popular P2P account market: cheap aged TG TData/.session, auto spamblock check aur escrow guarantee ke saath.',
    highlights: [
      'Direct verified LZT link + Anti-Scam filter rules',
      'Low $1-$5 crypto deposit guide',
      'Instant 2FA & Session clean steps',
    ],
    unlockedDetails: [
      'DIRECT LINK: https://lzt.market/telegram/',
      'HOW TO USE: Filter me "No Spamblock + 2FA Off/Included + Origin: Autoreg/Brute" select karein. Sirf $1-$5 USDT/LTC deposit karke pehla account test karein -> Login karte hi Settings > Devices clean karke apna naya 2FA PIN lagayein.',
    ].join('\n'),
  },
  {
    id: 'panel:hstock',
    category: 'panel',
    title: 'HStock.org — $1 Low Deposit Panel',
    shortTag: 'Sasta Lolzteam Alternative · $1 Min Deposit',
    defaultPriceInr: 249,
    description:
      'Lolzteam jaisa hi automated marketplace jahan sirf $1-$2 minimum deposit me saste TG, IG, WA, Discord aur Gmail accounts milte hain.',
    highlights: [
      'Low ~$1-$2 Crypto / Card deposit threshold',
      'Instant ZIP/JSON file download dashboard',
      'Seller rating & refund warranty rules',
    ],
    unlockedDetails: [
      'DIRECT LINK: https://hstock.org',
      'HOW TO USE: Top-up ~$1-$2 balance -> "Telegram Accounts (TData/Session)" category kholein -> High-rating seller se 1 account order karke @SpamBot par status verify karein.',
    ].join('\n'),
  },
  {
    id: 'panel:darkstore',
    category: 'panel',
    title: 'DarkStore.su — $0.50 Min Deposit Shop',
    shortTag: 'Cheapest Bulk Autoregs · $0.25/Account',
    defaultPriceInr: 249,
    description:
      'Lolzteam se bhi sasta automated digital store jahan $0.50 minimum deposit par $0.25-$0.60/pc bulk accounts start ho jaate hain.',
    highlights: [
      'Sabse kam minimum top-up ($0.50-$1)',
      'Bulk TG / IG / Gmail / FB stock rates',
      'Instant ticket replacement if invalid',
    ],
    unlockedDetails: [
      'DIRECT LINK: https://darkstore.store',
      'HOW TO USE: Chhota $1 deposit karein -> "Telegram Session + JSON" ya "Aged IG" pick karein -> Download TXT/ZIP immediately.',
    ].join('\n'),
  },
  {
    id: 'panel:dragonsim',
    category: 'panel',
    title: 'DragonSIM + 5SIM / SMS-Activate OTP',
    shortTag: 'WhatsApp & TG OTP ₹8-₹35 · Auto-Refund API',
    defaultPriceInr: 279,
    description:
      'WhatsApp, Telegram, Instagram aur Gmail OTP numbers sell karne ke liye real wholesale SIM/OTP panels + Python API integration.',
    highlights: [
      '5SIM + SMS-Activate + DragonSIM direct links',
      'OTP na aaye to 0rs charge / instant refund',
      'API key copy-paste ready for OTP Selling Bot',
    ],
    unlockedDetails: [
      'DIRECT LINKS: https://dragonsim.net | https://5sim.net | https://sms-activate.io',
      'HOW TO USE: Profile -> API Key copy karein -> Apne WhatsApp OTP Selling Bot me paste karein. Agar 3 min me OTP na aaye to Cancel button dabate hi paisa wallet me wapas aata hai.',
    ].join('\n'),
  },
  {
    id: 'panel:accsmarket',
    category: 'panel',
    title: 'AccsMarket + Multi-App Reseller Kit',
    shortTag: 'Aged YT / IG / FB / X / Gmail Wholesale',
    defaultPriceInr: 249,
    description:
      'All-in-one aged social & Gmail supplier directory jahan se saste rate me aged accounts kharidkar India me 2x-3x margin par sell karein.',
    highlights: [
      'Direct verified AccsMarket + backup links',
      '8-App profit calculator & margin sheet',
      'Account warm-up guide (0 ban rules)',
    ],
    unlockedDetails: [
      'DIRECT LINK: https://accsmarket.com',
      'HOW TO USE: Country/Age filter lagakar Gmail/IG/FB aged accounts $3-$5 test balance se buy karein. Always warm up new logins for 24-48 hours before mass DM.',
    ].join('\n'),
  },
  {
    id: 'panel:smm-wholesale',
    category: 'panel',
    title: 'Wholesale SMM Panels (JAP + Peakerr)',
    shortTag: 'Members/Followers ₹15-₹45/1K · Drip-Feed API',
    defaultPriceInr: 219,
    description:
      'Original mother SMM panels jahan ₹50-₹100 minimum top-up par 30D/60D Non-Drop Telegram members, IG followers & YT views milte hain.',
    highlights: [
      'JustAnotherPanel + Peakerr direct wholesale links',
      'Non-Drop Refill ID selection checklist',
      'API v2 key integration for automated reseller bot',
    ],
    unlockedDetails: [
      'DIRECT LINKS: https://justanotherpanel.com | https://peakerr.com',
      'HOW TO USE: Account banakar Account -> API Key generate karein. Hamesha "30D / 60D Non-Drop Refill" service choose karein aur Drip-Feed ON rakhein.',
    ].join('\n'),
  },
];

export const WEBSITE_CATALOG_ITEMS: MarketplaceCatalogItem[] = [
  {
    id: 'website:blackxera-storefront',
    category: 'website',
    title: 'BlackXera Startup Storefront Website',
    shortTag: 'Full React + Express + 24/7 Bot Webhook Site',
    defaultPriceInr: 599,
    deliverableFilename: 'blackxera_storefront_deploy_guide.txt',
    description:
      'Complete production digital selling website (dark UI, Telegram Bot Hub, UPI QR + UTR auto-verify, Wallet Recharge, Admin Price/Channel/Order Panel).',
    highlights: [
      'Live Telegram Bot UI + Full Admin Panel built-in',
      'Vercel 1-click serverless deployment',
      '24/7 Encrypted Telegram Webhook integrated',
    ],
    unlockedDetails: WEBSITE_FULL_APP_GUIDE,
    unlockedCode: WEBSITE_FULL_APP_GUIDE,
  },
  {
    id: 'website:smm-reseller-site',
    category: 'website',
    title: 'BlackXera SMM & Followers Order Website',
    shortTag: 'Single-File HTML Store + UPI QR + Bot Connect',
    defaultPriceInr: 399,
    deliverableFilename: 'blackxera_smm_order_website.html',
    description:
      'Ready-to-upload single `.html` SMM order website — kisi bhi free hosting (Vercel/Netlify/GitHub Pages) par daalein aur clients ko seedha Telegram Bot me bhejein.',
    highlights: [
      'Clean mobile-ready HTML + CSS + JS file',
      'Auto total ₹ calculator + 12-digit UTR check',
      'Direct @BotFather checkout redirect',
    ],
    unlockedDetails:
      'Download `blackxera_smm_order_website.html`, update `BOT_USERNAME` line inside `<script>`, and upload to Vercel/Netlify/GitHub Pages for free!',
    unlockedCode: WEBSITE_SMM_SOURCE,
  },
  {
    id: 'website:tg-session-shop',
    category: 'website',
    title: 'BlackXera TG Account & Session Shop Web',
    shortTag: 'TData / WA OTP / Bundle Landing Page HTML',
    defaultPriceInr: 399,
    deliverableFilename: 'blackxera_account_shop_website.html',
    description:
      'Premium responsive product grid website jo aapke Telegram Accounts, WhatsApp OTP aur Bot Kits ko alag-alag price par showcase & sell karti hai.',
    highlights: [
      'Responsive 3-card dark storefront UI',
      'Direct per-product Bot deep links (?start=...)',
      'Zero backend server needed — host free anywhere',
    ],
    unlockedDetails:
      'Download `blackxera_account_shop_website.html`, customize prices & bot username, and deploy free in 10 seconds!',
    unlockedCode: WEBSITE_TG_SHOP_SOURCE,
  },
];

const DEFAULT_BOT_PRICES: Record<string, number> = {
  'blackxera-tg-account-seller': 349,
  'blackxera-whatsapp-otp-seller': 299,
  'blackxera-voting-contest': 229,
  'blackxera-smm-reseller': 279,
  'blackxera-vip-access': 219,
  'blackxera-saved-msg': 299,
};

export const BOT_CATALOG_ITEMS: MarketplaceCatalogItem[] =
  STARTUP_BOT_SCRIPTS_CATALOG.map((b) => ({
    id: `bot:${b.id}`,
    category: 'bot' as const,
    title: b.title,
    shortTag: b.shortTag,
    description: b.description,
    defaultPriceInr: DEFAULT_BOT_PRICES[b.id] ?? 249,
    deliverableFilename: b.filename,
    highlights: b.highlights,
    unlockedDetails: `Install: ${b.requirements}\nFile: ${b.filename}\nRun: python ${b.filename}`,
    unlockedCode: b.code,
  }));

export const BUNDLE_CATALOG_ITEM: MarketplaceCatalogItem = {
  id: 'bundle:all-in-one',
  category: 'bundle',
  title: 'BlackXera Complete Startup Bundle (All-In-One)',
  shortTag: 'All 6 Bots + All 6 Panels + All 3 Websites + Support',
  defaultPriceInr: 799,
  description:
    'Ek baar pay karein aur sab kuch unlock karein: sabhi 6 BlackX Era .py bot codes, sabhi Lolzteam/HStock/DarkStore/SMM/OTP panels, aur sabhi 3 ready websites!',
  highlights: [
    'All 6 BlackX Era Python (.py) Bot Files',
    'All 6 Verified Low-Deposit Panels (Direct Links + Guides)',
    'All 3 Deployable Websites + Official Owner Support',
  ],
  unlockedDetails:
    'Full All-In-One Pack unlocked! Aap upar diye gaye har Bot Code, har Panel Guide aur har Website Source ko preview, copy aur download kar sakte hain.',
};

export const FULL_MARKETPLACE_CATALOG: MarketplaceCatalogItem[] = [
  BUNDLE_CATALOG_ITEM,
  ...BOT_CATALOG_ITEMS,
  ...PANEL_CATALOG_ITEMS,
  ...WEBSITE_CATALOG_ITEMS,
];

export function resolveItemPrice(
  item: MarketplaceCatalogItem,
  priceOverrides?: Record<string, number>,
  bundlePriceOverride?: number
): number {
  if (item.id === 'bundle:all-in-one' && bundlePriceOverride && bundlePriceOverride >= 200) {
    return Math.round(bundlePriceOverride);
  }
  const custom = priceOverrides?.[item.id];
  if (typeof custom === 'number' && custom >= 200) {
    return Math.round(custom);
  }
  return Math.max(200, item.defaultPriceInr);
}

export function isItemUnlockedForOrders(
  itemId: string,
  verifiedOrders: Array<{ itemId?: string; appFocus?: string; status?: string }>,
  isAdmin = false
): boolean {
  if (isAdmin) return true;
  if (!Array.isArray(verifiedOrders) || verifiedOrders.length === 0) return false;
  const target = FULL_MARKETPLACE_CATALOG.find((x) => x.id === itemId);
  const titleLower = target?.title.toLowerCase() || '';

  return verifiedOrders.some((o) => {
    if (o.status !== 'verified') return false;
    const oid = (o.itemId || '').trim();
    const af = (o.appFocus || '').toLowerCase();
    // Full bundle or legacy complete kit orders unlock everything
    if (
      !oid ||
      oid === 'bundle:all-in-one' ||
      af.includes('complete') ||
      af.includes('bundle') ||
      af.includes('all-in-one') ||
      af.includes('8-app') ||
      af.includes('6 blackx era')
    ) {
      return true;
    }
    if (oid === itemId) return true;
    if (titleLower && af.includes(titleLower)) return true;
    return false;
  });
}
