export const OWNER_ADMIN_GMAILS = [
  'vinitgodara453@gmail.com',
  'bajranggodara930@gmail.com',
] as const;

export function isOwnerAdminGmail(gmail?: string | null): boolean {
  if (!gmail) return false;
  const clean = gmail.trim().toLowerCase();
  return OWNER_ADMIN_GMAILS.some((allowed) => allowed === clean);
}

export function buildCompleteStartupTelegramText(params: {
  brandName: string;
  ownerHandle: string;
  orderId: string;
  buyerName: string;
  buyerGmail: string;
  buyerTelegram: string;
  utr: string;
  amountInr: number;
  siteUrl: string;
}): string {
  return [
    `${params.brandName} · VERIFIED STARTUP PACK (${params.orderId})`,
    `Buyer: ${params.buyerName} (${params.buyerGmail})`,
    `Telegram: ${params.buyerTelegram} | Paid: ₹${params.amountInr} | UTR: ${params.utr}`,
    ``,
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
    `  Safety Tools: https://t.me/SpamBot (Check "Good news, no limits") | https://my.telegram.org | https://t.me/BotFather`,
    `  Basic Use: Har panel me pehle sirf $1-$5 (₹100-₹450) crypto test deposit karein -> "No Spamblock" filter lagayein -> TData/Session lete hi Settings > Devices clean karke 2FA lagayein.`,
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
    `4) BLACKX ERA — 6 READY BOT CODE FILES INCLUDED:`,
    `- blackxera_tg_account_selling_bot.py (TG TData/Session Selling Bot)`,
    `- blackxera_whatsapp_otp_selling_bot.py (WhatsApp & App OTP Bot)`,
    `- blackxera_voting_contest_bot.py (Force-Join Channel Voting Bot)`,
    `- blackxera_smm_reseller_bot.py (SMM API v2 Reseller Bot)`,
    `- blackxera_vip_channel_access_bot.py (Single-Use Paid Channel Bot)`,
    `- blackxera_saved_messages_deliverer_bot.py (Saved Messages Auto-Forwarder)`,
    `- Store URL: ${params.siteUrl} (Website par Verified buyers sabhi .py files directly download bhi kar sakte hain)`,
    ``,
    `Official Owner Support: ${params.ownerHandle}`,
  ].join('\n');
}
