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
    `- Telegram Account Panel & Safety Tools (TData / Session+JSON):`,
    `  Spam Check Bot: https://t.me/SpamBot (Must say "Good news, no limits")`,
    `  API ID/Hash Portal: https://my.telegram.org (For Telethon/Pyrogram bots)`,
    `  Bot Creator: https://t.me/BotFather (Create your store delivery bot)`,
    `  Basic Use: Paste TData in Telegram Portable OR load .session+.json in Termux -> Check Settings > Devices -> Terminate old sessions -> Change 2FA password.`,
    ``,
    `2) FAKE PANEL SE BACHNE KE 3 GOLDEN RULES:`,
    `- Kabhi bhi bina live dashboard/API wale Telegram DM seller ko ₹500–₹2000 advance mat dein.`,
    `- Har naye panel me pehle sirf ₹50–₹100 deposit karke 100 members test karein.`,
    `- "No Refill" ₹10 wale bot members avoid karein; hamesha "Non-Drop + Refill" select karein.`,
    ``,
    `3) HAR APP KA SELLING BASIC GUIDE:`,
    `- Telegram: Aged IDs se max 15–20 invites/day (60s gap) + Force-Join Bot + Panel Drip-Feed.`,
    `- Instagram: 7–12s hook Reels + Story DM keyword + HQ Refill Followers (Account Public rakhein).`,
    `- WhatsApp: Dual-App + Fresh Country OTP + 2FA PIN + 48h warm-up before Status Catalog.`,
    `- YouTube / FB / X / Discord / Gmail: Aged Gmail + 16-digit App Password for FamPay/Bank alerts.`,
    ``,
    `4) SAVED MESSAGES AUTO-DELIVERY SETUP (TERMUX / PC):`,
    `- Store URL: ${params.siteUrl}`,
    `- Apne selling ZIPs/PDFs Telegram Saved Messages ("me") me save karein aur saved_delivery.py run karein.`,
    ``,
    `Official Owner Support: ${params.ownerHandle}`,
  ].join('\n');
}
