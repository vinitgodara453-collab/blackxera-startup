export const OWNER_ADMIN_GMAILS = [
  'vinitgodara453@gmail.com',
  'bajranggodara930@gmail.com',
] as const;

export function isOwnerAdminGmail(gmail?: string | null): boolean {
  if (!gmail) return false;
  const clean = gmail.trim().toLowerCase();
  return OWNER_ADMIN_GMAILS.some((allowed) => allowed === clean);
}

export interface PanelCategoryGuide {
  id: 'smm' | 'otp' | 'tg_accounts' | 'auto_store';
  name: string;
  badge: string;
  priceRange: string;
  summary: string;
  trustedCriteria: string[];
  basicSteps: string[];
  fakeRedFlags: string[];
}

export const STARTUP_PANELS_CATALOG: PanelCategoryGuide[] = [
  {
    id: 'smm',
    name: 'Wholesale SMM Panel (Members · Followers · Views)',
    badge: 'Best & Cheapest Rates',
    priceRange: '₹22 – ₹45 per 1,000',
    summary:
      'Channel/Group me Non-Drop members, Instagram followers, YouTube views aur Reels boost dene ke liye wholesale API v2 panel kaise choose aur use karein.',
    trustedCriteria: [
      'Live API v2 endpoint (/api/v2 with action=balance & action=services)',
      'Refill button aur clear 30D/60D/90D Non-Drop tag har service ke aage likha ho',
      'Minimum ₹50–₹100 UPI/Crypto test deposit allowed ho (₹2000 force deposit wale avoid karein)',
      'Standard wholesale providers: JAP / Peakerr / BulkFollows / Indian API v2 Main Panels',
    ],
    basicSteps: [
      '1. Panel par account banakar sirf ₹50–₹100 add karein aur pehle apne khud ke test channel par 100 members order lagayein.',
      '2. Service ID list me "Non-Drop + Refill" pick karein (₹10–₹15 wale No-Refill fake bots avoid karein).',
      '3. Public link (@channel ya post URL) daalein, Drip-Feed ON karein, aur status "Completed" hone par client ko report dein.',
    ],
    fakeRedFlags: [
      'Bina website/API ke sirf Telegram DM me advance ₹1000+ maangne wale fake channels.',
      '"Lifetime 0% drop for ₹5" jaise impossible claims — real servers par itni sasti cost nahi hoti.',
    ],
  },
  {
    id: 'otp',
    name: 'All-App OTP & Virtual Number Panel (WA · TG · Gmail)',
    badge: 'Auto-Refund If No SMS',
    priceRange: '₹8 – ₹35 per OTP',
    summary:
      'WhatsApp, Telegram, Instagram, Google/Gmail aur Discord verify karne ke liye real virtual numbers (India +91, Indonesia +62, UK +44).',
    trustedCriteria: [
      'Standard OTP API support (SMS-Activate / 5SIM / GrizzlySMS / TigerSMS compatible)',
      'Agar 10 minute ke andar OTP SMS nahi aaye to 100% balance auto-refund hota ho',
      'Real-time country stock count aur per-app success rate dikhta ho',
    ],
    basicSteps: [
      '1. Panel me country (+91 India ya +62 Indo) aur app (Telegram / WhatsApp / Gmail) select karein.',
      '2. Phone number milte hi app me paste karein aur OTP bhejein; 15–45 sec me panel par 5–6 digit code aa jayega.',
      '3. Account khulte hi immediately Settings > Two-Step Verification PIN set karein taaki number secure rahe.',
    ],
    fakeRedFlags: [
      'No-Refund OTP bots jo number expire hone par bhi paise kaat lete hain.',
      'Purane reused numbers jahan pehle se 2FA lock laga ho — hamesha fresh pool use karein.',
    ],
  },
  {
    id: 'tg_accounts',
    name: 'Telegram Account Panel (TData · Session + JSON · Aged)',
    badge: 'SpamBot Clean Verified',
    priceRange: '₹22 – ₹85 per ID',
    summary:
      'Group member adding, Telethon/Pyrogram bots, aur safe selling ke liye Aged TG IDs (TData & Session+JSON) kaise verify aur login karein.',
    trustedCriteria: [
      'Har account @SpamBot par "Good news, no limits are currently applied" status pass karta ho',
      '2FA password ya to OFF ho ya handover ke waqt buyer ko diya jaye',
      'PC ke liye TData folder aur Bot/Termux ke liye .session + .json dono format available hon',
    ],
    basicSteps: [
      '1. TData ZIP extract karke Telegram Desktop Portable ke folder me rakhein — bina OTP direct login khul jayega.',
      '2. Khulte hi Settings > Privacy & Security > Active Sessions me baaki purane devices Terminate karein.',
      '3. Turant apna naya 2FA password + recovery email lagayein aur ek proxy par max 2–3 accounts chalayein.',
    ],
    fakeRedFlags: [
      'Shared/stolen accounts jisme purana owner kabhi bhi session kick kar de.',
      'Fresh 1-day VoIP accounts jo 1 message bhejte hi ban/freeze ho jate hain.',
    ],
  },
  {
    id: 'auto_store',
    name: 'Saved Messages Auto-Delivery & Store Panel',
    badge: '₹0/Month Hosting',
    priceRange: 'Free Vercel + Termux',
    summary:
      'Apne personal Telegram Saved Messages ("me") se har verified buyer ke Telegram par bina haath lagaye automatic files, scripts aur panels send karna.',
    trustedCriteria: [
      'Real payment verification: jab tak UPI QR par payment receive verify na ho tab tak approval nahi',
      'Owner-only Gmail Admin Panel jahan har buyer ka Gmail, TG, UTR aur exact time record hota hai',
      'Saved Messages forwarder (`saved_delivery.py`) phone ke Termux ya free cloud par 24/7 chalta hai',
    ],
    basicSteps: [
      '1. Apne saare courses, scripts aur PDFs apne Telegram "Saved Messages" ya Private Vault channel me save karein.',
      '2. Admin Panel me Bot Token + Vault ID ya Termux me `saved_delivery.py` chalayein.',
      '3. Buyer ₹200 pay karega -> Aap Approve ya Auto-Verify karenge -> Buyer ke Telegram & Saved Messages me turant saara pack chala jayega.',
    ],
    fakeRedFlags: [
      'Aise fake store scripts jo bina UTR check kiye kisi ko bhi free me kit unlock kar dete hain.',
      'Hardcoded third-party links jahan customer aapke paas aane ke bajay kisi aur ko pay kar de.',
    ],
  },
];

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
    `${params.brandName} · Complete Selling Startup Pack (Order ${params.orderId})`,
    `Buyer: ${params.buyerName} (${params.buyerGmail})`,
    `Telegram: ${params.buyerTelegram} | Paid: ₹${params.amountInr} | UTR: ${params.utr}`,
    ``,
    `1) CHEAPEST & REAL PANELS (NO FAKE SCAMS):`,
    `- SMM Members/Followers Panel (₹22–₹45 / 1K): Use live API v2 panels (JAP / Peakerr / BulkFollows style). Always pick "30D/60D Non-Drop Refill" & test ₹50 first. Avoid no-API DM channels.`,
    `- All-App OTP Panel (₹8–₹35 / OTP): Use SMS-Activate / 5SIM / GrizzlySMS protocol with Auto-Refund if SMS fails in 10 mins. Turn on 2-Step PIN immediately after OTP.`,
    `- TG Account Panel (₹22–₹85 / ID): Buy TData or .session+.json only after checking @SpamBot ("Good news, no limits"). Terminate old sessions & change 2FA immediately.`,
    ``,
    `2) APP-BY-APP BASIC SETUP:`,
    `- Telegram: 15–20 invites/day per aged ID (60s gap) + Force-Join Bot + Drip-Feed Non-Drop Panel.`,
    `- Instagram: 7–12s Reels + Story DM keyword + HQ Refill Followers (keep Profile Public).`,
    `- WhatsApp: Dual-App + Country +91/+62 OTP + 2FA PIN + 48h warm-up before bulk Status/Catalog.`,
    `- YouTube / FB / X / Discord / Gmail: Use aged Gmail IMAP App Password (16-digit) for payment auto-alerts.`,
    ``,
    `3) SAVED MESSAGES AUTO-DELIVERY SETUP:`,
    `- Store URL: ${params.siteUrl}`,
    `- Put your selling files in Telegram Saved Messages ("me") or Private Vault Channel.`,
    `- Run saved_delivery.py (Telethon) in Termux/PC -> forwards files automatically on verified orders.`,
    ``,
    `Official Owner Support: ${params.ownerHandle}`,
  ].join('\n');
}
