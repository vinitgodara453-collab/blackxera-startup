import { AppBrandId } from '../components/startup/RealAppIcons';

export interface StartupAppPlaybook {
  id: AppBrandId;
  name: string;
  shortTag: string;
  summary: string;
  buyCostPer1K: number;
  sellPricePer1K: number;
  unitName: string;
  vaultMessageIds: string;
  realBasicSteps: {
    title: string;
    detail: string;
  }[];
  panelFastSteps: {
    title: string;
    detail: string;
  }[];
  accountPanelSteps: {
    title: string;
    detail: string;
  }[];
  sampleApiPayload: string;
}

export interface StartupOwnerConfig {
  brandName: string;
  ownerHandle: string;
  upiId: string;
  startupPriceInr: number;
  ownerPassword: string;
  supportTelegram: string;
  channelTelegram: string;
  botToken: string;
  botUsername: string;
  vaultChatId: string;
  defaultMessageIds: string;
  broadcastChannels?: string;
  deliveryMode: 'bot_vault' | 'saved_messages_userbot';
  itemPrices?: Record<string, number>;
}

export const DEFAULT_STARTUP_OWNER: StartupOwnerConfig = {
  brandName: 'BlackXera Startup',
  ownerHandle: '@DEVELOPERxEra',
  upiId: 'sihagchoudhary1@fam',
  startupPriceInr: 200,
  ownerPassword: 'admin123',
  supportTelegram: 'https://t.me/DEVELOPERxEra',
  channelTelegram: 'https://t.me/DEVELOPERxEra',
  botToken: '',
  botUsername: 'BlackXeraDeliveryBot',
  vaultChatId: '-100',
  defaultMessageIds: '2,3,4',
  broadcastChannels: '',
  deliveryMode: 'bot_vault',
  itemPrices: {},
};

export const STARTUP_APPS_CATALOG: StartupAppPlaybook[] = [
  {
    id: 'telegram',
    name: 'Telegram',
    shortTag: 'Members · TG Panel · Saved Msg Bot',
    summary:
      'Channel/Group me Real + Panel members add karna, Aged TG Accounts (TData/Session) panel chalana, aur Saved Messages se auto-delivery set karna.',
    buyCostPer1K: 35,
    sellPricePer1K: 90,
    unitName: '1,000 Members',
    vaultMessageIds: '2,3',
    realBasicSteps: [
      {
        title: '1. Aged Accounts se Safe Group Inviting',
        detail:
          '2–6 months aged TG account lein. Ek account se din me sirf 15–20 target members add karein aur har add ke beech 45–90 second gap rakhein taaki PeerFlood/Limit na aaye.',
      },
      {
        title: '2. Force-Join Channel Bot Funnel (100% Real)',
        detail:
          'Apne Store ya Giveaway Bot me "Must Join Channel" rule lagayein. Har naya buyer jab gift code ya free demo check karega, wo aapke channel me real member bankar join hoga.',
      },
      {
        title: '3. Cross-Promo & Niche Directory',
        detail:
          'Same category ke 2–3 chhote channels ke saath cross-shoutout karein aur apne bio me direct @bot ya store link rakhein — isse 0 drop real buyers milte hain.',
      },
    ],
    panelFastSteps: [
      {
        title: '1. Non-Drop vs Drop Service Pehchan',
        detail:
          'SMM Panel API me ₹15–₹25 wale "No-Refill" fake members jaldi drop hote hain. Client ko hamesha "30D / 90D Refill Non-Drop" Service ID dein taaki trust bana rahe.',
      },
      {
        title: '2. Drip-Feed Order Setting',
        detail:
          'Public channel username (@channel) daalkar ek baar me 5,000 bhejne ke bajay Drip-Feed (e.g. 500 every 60 mins) on karein — channel bilkul natural grow hota dikhta hai.',
      },
      {
        title: '3. Auto Order + Refill API Hook',
        detail:
          'API v2 par action=add, service=ID, link=t.me/channel, quantity=1000 bhejte hi instant fulfillment start hota hai aur order ID se refill track hota hai.',
      },
    ],
    accountPanelSteps: [
      {
        title: '1. TData Folder vs Session + JSON Use',
        detail:
          'TData folder Telegram Desktop portable me paste karke seedha bina OTP open karein. Telethon/Pyrogram bots chalane ke liye .session + .json file mount karein.',
      },
      {
        title: '2. Buy Karte Hi 2FA & Session Clean',
        detail:
          'Account kholte hi Settings > Devices me check karein ki sirf aapka device login hai, aur purana 2FA badalkar apna naya recovery password lagayein.',
      },
      {
        title: '3. Low-Deposit LZT-Style Markets & Warm-up',
        detail:
          'Lolzteam (LZT) jaisi same P2P escrow & automated TData shops ke saare cheap direct links ($1–$5 low top-up) aur BlackX Era TG Selling Bot file payment approve hote hi aapko mil jati hai. Har 2–3 accounts par alag proxy ya airplane-mode IP rotation rakhein.',
      },
    ],
    sampleApiPayload: `POST https://your-smm-panel.com/api/v2
key=YOUR_API_KEY&action=add&service=1042&link=https://t.me/your_channel&quantity=1000`,
  },
  {
    id: 'instagram',
    name: 'Instagram',
    shortTag: 'Followers · Reels Reach · Aged IDs',
    summary:
      'Instagram followers (Real Reels + Non-Drop Panel), likes/views packages sell karna aur fresh/aged IDs ko safe login rakhna.',
    buyCostPer1K: 28,
    sellPricePer1K: 75,
    unitName: '1,000 Followers',
    vaultMessageIds: '4',
    realBasicSteps: [
      {
        title: '1. Trending Audio + Niche Hook Reels',
        detail:
          'Roz 1–2 short 7–12 sec Reels post karein jisme pehle 2 second me clear hook ho aur pinned comment me store link ya DM keyword likha ho.',
      },
      {
        title: '2. Story Poll & DM Automation Reply',
        detail:
          'Story par "Setup chahiye? Yes/No" poll lagayein aur reply karne walon ko seedha apna ₹200 Startup link DM karein.',
      },
      {
        title: '3. Safe Profile Warming',
        detail:
          'Naye account me pehle 3 din sirf 5–10 natural likes/follows karein; ek saath 100+ follow karne se Action Blocked aata hai.',
      },
    ],
    panelFastSteps: [
      {
        title: '1. Non-Drop Guarantee Category Pick Karein',
        detail:
          'Instagram me hamesha "HQ Old Accounts + 30/60 Days Refill" select karein. Account Public hona zaroori hai, Private ID par panel order cancel ho jata hai.',
      },
      {
        title: '2. Views + Likes Ratio Balance Rakhein',
        detail:
          'Agar 1,000 followers add kar rahe hain to saath me 5K Reels Views + 300 Likes bundle karke sell karein — profile real lagti hai aur profit double hota hai.',
      },
      {
        title: '3. Flag For Review Warning Off Rule',
        detail:
          'Client ke Instagram settings me "Flag for review" option off karwayein taaki refill/panel followers automatically filter na hon.',
      },
    ],
    accountPanelSteps: [
      {
        title: '1. 2FA Authenticator Code Storage',
        detail:
          'Aged IG accounts buy karne ke baad email verify karke 2FA secret key save karein — har login par OTP ki jagah 2FA code chalega.',
      },
      {
        title: '2. Device Fingerprint Hygiene',
        detail:
          'Ek browser ya app clone me multiple accounts login na karein; alag Chrome profile ya anti-detect container use karein.',
      },
      {
        title: '3. OTP Server 3 Verification Flow',
        detail:
          'Naye IG ID verify karne ke liye Store ke Server 3 -> Instagram +91/+62 route se fresh OTP lein.',
      },
    ],
    sampleApiPayload: `POST https://your-smm-panel.com/api/v2
key=YOUR_API_KEY&action=add&service=2110&link=https://instagram.com/username&quantity=1000`,
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    shortTag: 'OTP Numbers · Broadcast · Auto-Reply',
    summary:
      'WhatsApp OTP activation numbers sell karna, WhatsApp Business Catalog + Auto-Reply funnel banana aur broadcast ban se bachna.',
    buyCostPer1K: 16,
    sellPricePer1K: 45,
    unitName: '1 Activated Number',
    vaultMessageIds: '5',
    realBasicSteps: [
      {
        title: '1. WhatsApp Business Greeting & Quick Replies',
        detail:
          'WhatsApp Business me Auto-Greeting message + /price, /upi, /qr shortcuts banayein taaki customer message karte hi 2 sec me rate list paa le.',
      },
      {
        title: '2. Status + Catalog Funnel (Zero Ban)',
        detail:
          'Unknown logon ko bulk spam bhejne ke bajay apna number save karwayein — Status views se daily orders bina account ban ke aate hain.',
      },
      {
        title: '3. Community Group Announcement Lock',
        detail:
          'Apne buyers ko "Only Admins Can Message" Updates Group me rakhein jahan daily live stock aur offers post hon.',
      },
    ],
    panelFastSteps: [
      {
        title: '1. Fresh Number Clean Country Selection',
        detail:
          'Server 2 (WhatsApp OTP) me India (+91), Indonesia (+62), ya UK (+44) select karein. Official WhatsApp Business app par number try karna zyada stable rehta hai.',
      },
      {
        title: '2. 6-Digit PIN (Two-Step Verification)',
        detail:
          'Number activate hote hi Settings > Account > Two-step verification on karein taaki virtual number dobara recycle hone par bhi account safe rahe.',
      },
      {
        title: '3. Warm-Up 48 Hours Before Messaging',
        detail:
          'Naye WhatsApp number se pehle 24–48 hours me sirf known contacts se 5–10 normal chats karein; turant unknown DMs karne par ban lagta hai.',
      },
    ],
    accountPanelSteps: [
      {
        title: '1. Live OTP Polling Flow',
        detail:
          'Store me Number allocate hone ke baad WhatsApp par SMS/Call OTP request karein aur turant "Poll SMS OTP" dabakar 6-digit code copy karein.',
      },
      {
        title: '2. Failed OTP Auto-Refund Rule',
        detail:
          'Agar 10 minutes tak SMS na aaye to number cancel karein — clean OTP provider gateways par unused number balance turant wallet me wapas aata hai.',
      },
      {
        title: '3. Same Device Cloning Check',
        detail:
          'Ek phone par Dual App / Parallel Space ke saath clean network (airplane mode toggle) rakhne se activation success rate 95%+ rehta hai.',
      },
    ],
    sampleApiPayload: `GET https://api.sms-activate.io/stubs/handler_api.php?api_key=KEY&action=getNumber&service=wa&country=22`,
  },
  {
    id: 'youtube',
    name: 'YouTube',
    shortTag: 'Subscribers · Views · Watch Hours',
    summary:
      'YouTube Subscribers, Shorts Views, Watch-Time panels sell karna aur organic tutorial videos se regular ₹200 kit buyers laana.',
    buyCostPer1K: 45,
    sellPricePer1K: 130,
    unitName: '1,000 Views / Subs',
    vaultMessageIds: '6',
    realBasicSteps: [
      {
        title: '1. Short Tutorial + Pinned Comment Link',
        detail:
          '30–45 second screen-recording demo daalein ("Telegram/SMM Business ₹200 me kaise start karein") aur pinned comment me store link rakhein.',
      },
      {
        title: '2. High-Retention Views First',
        detail:
          'Video upload ke pehle 2 hours me clear thumbnail + title keywords lagayein taaki YouTube Search aur Shorts feed se organic reach mile.',
      },
      {
        title: '3. Trust Proof Playlist',
        detail:
          'Live working website aur auto-delivery demo ka 1-minute unlisted ya public video link buyers ko WhatsApp/TG par bhejein — conversion 3x badhta hai.',
      },
    ],
    panelFastSteps: [
      {
        title: '1. Watch-Time Ke Liye 60+ Min Video Rule',
        detail:
          '4,000 Watch-Hours panel orders ke liye client ke channel par kam se kam ek 60-minute ki public video honi zaroori hai.',
      },
      {
        title: '2. Non-Drop Subscribers Service',
        detail:
          'YouTube par saste bot subscribers 24h me audit hokar hatt jaate hain — hamesha "Slow 50-100/day + Refill" subscriber package sell karein.',
      },
      {
        title: '3. Suggested / External Views Mix',
        detail:
          'Channel monetization safety ke liye Native Search / Suggested traffic source wale view services prefer karein.',
      },
    ],
    accountPanelSteps: [
      {
        title: '1. Aged Gmail Login Hygiene',
        detail:
          'YouTube operations ke liye aged recovery-linked Gmail IDs use karein; fresh IDs par comment/subscribe limits lagti hain.',
      },
      {
        title: '2. Brand Account Role Delegation',
        detail:
          'Client ke channel par Manager invite ke through kaam karein, main owner Gmail password maangne ki zaroorat nahi padti.',
      },
      {
        title: '3. Analytics Verification',
        detail:
          'Order complete hone ke 24–48 hours baad YouTube Studio > Realtime me count confirm karke buyer ko screenshot dein.',
      },
    ],
    sampleApiPayload: `POST https://your-smm-panel.com/api/v2
key=YOUR_API_KEY&action=add&service=3055&link=https://youtube.com/watch?v=VIDEO_ID&quantity=1000`,
  },
  {
    id: 'facebook',
    name: 'Facebook',
    shortTag: 'Page Followers · Video Views · Marketplace',
    summary:
      'Facebook Page followers, Reels views, aur Marketplace/Groups se daily digital product buyers lane ka complete basic setup.',
    buyCostPer1K: 22,
    sellPricePer1K: 65,
    unitName: '1,000 Page Followers',
    vaultMessageIds: '7',
    realBasicSteps: [
      {
        title: '1. Niche Digital Service Groups',
        detail:
          'SMM, Freelance, aur Online Business FB groups me value posts daalein — "Direct link" ki jagah "Comment SETUP for link" likhne par reach drop nahi hoti.',
      },
      {
        title: '2. Reels Cross-Posting from Instagram',
        detail:
          'Jo Reels Instagram par banayi hain wahi Facebook Page par cross-post karein — FB bonus & organic discovery dono milte hain.',
      },
      {
        title: '3. WhatsApp CTA Button on Page',
        detail:
          'Facebook Page ke main button ko WhatsApp ya Telegram link se connect karein.',
      },
    ],
    panelFastSteps: [
      {
        title: '1. Profile vs Page Followers Check',
        detail:
          'Order dalte waqt confirm karein ki link Classic Page ka hai ya Professional Profile ka, kyunki SMM panels me dono ki Service ID alag hoti hai.',
      },
      {
        title: '2. 5-Minute Live Stream / Post Boost',
        detail:
          'Video views packages ke saath post reactions add karne par client page ka engagement trust score fast badhta hai.',
      },
      {
        title: '3. Public Visibility Mandatory',
        detail:
          'Country ya Age restrictions on hone par panel API order fail karta hai — page "Everyone" par public rakhein.',
      },
    ],
    accountPanelSteps: [
      {
        title: '1. Cookie + 2FA Recovery Backup',
        detail:
          'Aged FB IDs buy karte waqt recovery codes aur cookie JSON save rakhein taaki checkpoint lock na aaye.',
      },
      {
        title: '2. Server 3 Facebook OTP',
        detail:
          'Fresh FB verification ke liye All App OTP me Facebook (+91 / +62) server use karein.',
      },
      {
        title: '3. Gradual Group Sharing',
        detail:
          'Ek ID se din me max 3–5 groups me share karein taaki temporary link block na lage.',
      },
    ],
    sampleApiPayload: `POST https://your-smm-panel.com/api/v2
key=YOUR_API_KEY&action=add&service=4020&link=https://facebook.com/yourpage&quantity=1000`,
  },
  {
    id: 'x',
    name: 'X (Twitter)',
    shortTag: 'Followers · Reposts · Crypto/Tech Reach',
    summary:
      'X followers, impressions, aur high-ticket international/crypto reselling services chalane ka step-by-step setup.',
    buyCostPer1K: 60,
    sellPricePer1K: 160,
    unitName: '1,000 Followers',
    vaultMessageIds: '8',
    realBasicSteps: [
      {
        title: '1. Thread + Proof Screenshot Format',
        detail:
          'Apne dashboard aur auto-delivery bot ke clean screenshots ke saath 4-tweet thread post karein aur end me ₹200 kit link attach karein.',
      },
      {
        title: '2. Reply Marketing on Big Tech Posts',
        detail:
          'Relevant creators ke posts par helpful reply dein; link spam karne se X shadowban karta hai, profile bio me link rakhein.',
      },
      {
        title: '3. Pin Your Pricing Card',
        detail:
          'Apni BlackXera Startup rate card image ko profile par Pin karein.',
      },
    ],
    panelFastSteps: [
      {
        title: '1. Token / HQ Aged Profile Followers',
        detail:
          'X spam filter bahut strict hai — sirf NFT/Aged HQ Follower services select karein jisme Refill active ho.',
      },
      {
        title: '2. Impressions + Bookmarks Bundle',
        detail:
          'Post views (impressions) aur bookmarks saste milte hain aur client tweets ko algorithm boost dene me kaam aate hain.',
      },
      {
        title: '3. Username Change Warning',
        detail:
          'Order chalne ke dauran @handle change na karein, warna refill track toot jata hai.',
      },
    ],
    accountPanelSteps: [
      {
        title: '1. Auth Token Login Setup',
        detail:
          'Bulk X accounts cookies (`auth_token`) ke saath browser extension me bina email OTP ke directly open hote hain.',
      },
      {
        title: '2. All App OTP Server 3 Verification',
        detail:
          'Phone verification ke liye X (Twitter) route par clean +44 ya +91 number allocate karein.',
      },
      {
        title: '3. Bio & Avatar Lock',
        detail:
          'Login ke turant baad sabhi fields ek saath edit na karein; 1–2 ghante ke gap me profile update karein.',
      },
    ],
    sampleApiPayload: `POST https://your-smm-panel.com/api/v2
key=YOUR_API_KEY&action=add&service=5108&link=https://x.com/handle&quantity=500`,
  },
  {
    id: 'discord',
    name: 'Discord',
    shortTag: 'Server Members · Online Boosts · Token Use',
    summary:
      'Discord offline/online server members, Nitro boosts reselling, aur verified accounts manage karne ka clear workflow.',
    buyCostPer1K: 55,
    sellPricePer1K: 140,
    unitName: '1,000 Members',
    vaultMessageIds: '9',
    realBasicSteps: [
      {
        title: '1. Clean Roles + Verification Gate',
        detail:
          'Apne Discord server me #announcements, #rates, aur #auto-delivery channels banayein aur reaction verification lagayein.',
      },
      {
        title: '2. Webhook Order Alerts',
        detail:
          'Store ke har order par apne private Discord #orders channel me instant webhook log bhejein.',
      },
      {
        title: '3. Gaming & Dev Communities',
        detail:
          'Partner channels aur disboard tags se real members invite karein.',
      },
    ],
    panelFastSteps: [
      {
        title: '1. Permanent Invite Link Mandatory',
        detail:
          'Discord member orders dalne se pehle Invite Link ko "Never Expire + No Max Uses" par set karein aur Anti-Raid bot temporarily pause karein.',
      },
      {
        title: '2. Online vs Offline Members',
        detail:
          'Gaming/Trading servers "Online Members" chahte hain jis par aap 2x zyada margin charge kar sakte hain.',
      },
      {
        title: '3. Server Boosts (Level 3)',
        detail:
          '14 Boosts pakadkar Server Level 3 upgrade service sell karna high-margin category hai.',
      },
    ],
    accountPanelSteps: [
      {
        title: '1. Email + Phone Verified Tokens',
        detail:
          'Sirf Full-Verified Discord accounts (Email + Phone) lein taaki naye server join karne par captcha lock na aaye.',
      },
      {
        title: '2. Server 3 Discord OTP',
        detail:
          'Account verify karne ke liye Store ke Discord OTP option se 1-click SMS lein.',
      },
      {
        title: '3. Clean Residential Proxy',
        detail:
          'Discord IP flags quickly catch karta hai, isliye multi-account management me clean IP rakhein.',
      },
    ],
    sampleApiPayload: `POST https://your-smm-panel.com/api/v2
key=YOUR_API_KEY&action=add&service=6012&link=https://discord.gg/INVITE_CODE&quantity=500`,
  },
  {
    id: 'gmail',
    name: 'Google / Gmail',
    shortTag: 'Aged Gmails · Recovery Setup · OTP Verify',
    summary:
      'Aged Gmail accounts create/manage karna, App Passwords (FamPay/SMTP alerts) banana aur Google OTP verification use karna.',
    buyCostPer1K: 15,
    sellPricePer1K: 40,
    unitName: '1 Verified Gmail',
    vaultMessageIds: '10',
    realBasicSteps: [
      {
        title: '1. App Password for Payment Alerts (IMAP)',
        detail:
          'Google Account > Security > 2-Step Verification on karke 16-digit App Password banayein — isi se FamPay/Bank email UTR auto-verify chalta hai.',
      },
      {
        title: '2. Clean Recovery Email Binding',
        detail:
          'Har seller/business Gmail par apna recovery email aur backup codes download karke surakshit rakhein.',
      },
      {
        title: '3. Brand Name Domain Alias',
        detail:
          'Store support ke liye clean professional Gmail ya custom domain forwarder set karein.',
      },
    ],
    panelFastSteps: [
      {
        title: '1. Aged vs Fresh Gmail Demand',
        detail:
          '6–12 months aged Gmails YouTube, Play Console aur Ads agencies me high rate par bikte hain.',
      },
      {
        title: '2. Multi-Device Clean Export Format',
        detail:
          'Buyers ko email:password:recovery_email:2fa_backup ke saaf format me deliver karein.',
      },
      {
        title: '3. Instant Replacement Policy',
        detail:
          'First-login check warranty (30 minutes) dene se repeat customers bante hain.',
      },
    ],
    accountPanelSteps: [
      {
        title: '1. Server 3 Google / Gmail OTP Route',
        detail:
          'Naya Gmail phone verify karne ke liye Store ke Google/Gmail OTP server se fresh number use karein.',
      },
      {
        title: '2. IP Rotation Before Signup',
        detail:
          'Ek hi browser/IP par lagatar 3 se zyada Gmail na banayein; Incognito + fresh IP use karein.',
      },
      {
        title: '3. Recovery Lock Check',
        detail:
          'Purchase ke baad turant purana recovery phone/email remove karke apna add karein.',
      },
    ],
    sampleApiPayload: `GET https://api.sms-activate.io/stubs/handler_api.php?api_key=KEY&action=getNumber&service=go&country=22`,
  },
];
