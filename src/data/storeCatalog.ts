import {
  OtpAppOption,
  OtpCountryRoute,
  OtpProviderConfig,
  RedeemCode,
  ResellerApiSettings,
  SmmApiProviderConfig,
  SmmPackage,
  StoreConfig,
  StoreUser,
  SupportTicket,
  TelegramVaultConfig,
  TgAccountProduct,
} from '../types/store';

export const DEFAULT_STORE_CONFIG: StoreConfig = {
  storeName: 'BlackXera.Store',
  upiId: 'vinit-godara@fam',
  minDepositInr: 100,
  autoApproveDeposits: true,
  maintenanceMode: false,
  broadcastBanner: '',
  adminPassword: 'admin123',
  fampayImapEmail: '',
  bharatPeMerchantId: '',
  supportTelegram: 'https://t.me/SHIVAMH4REEE',
  channelTelegram: 'https://t.me/BOT_CODE_MEKAR',
};

export const INITIAL_REDEEM_CODES: RedeemCode[] = [
  { id: 'rc-1', code: 'XERA50', amountInr: 50, usesLeft: 25, active: true },
  { id: 'rc-2', code: 'VIP100', amountInr: 100, usesLeft: 10, active: true },
];

export const INITIAL_SMM_API: SmmApiProviderConfig = {
  providerName: 'Primary SMM Gateway',
  apiUrl: 'https://justanotherpanel.com/api/v2',
  apiKey: '',
  connected: false,
};

export const INITIAL_OTP_PROVIDER: OtpProviderConfig = {
  providerName: '5sim / SMS-Activate Gateway',
  apiUrl: 'https://api.sms-activate.io/stubs/handler_api.php',
  apiKey: '',
  server1Enabled: true,
  server2Enabled: true,
  server3Enabled: true,
};

export const INITIAL_RESELLER_SETTINGS: ResellerApiSettings = {
  enabled: true,
  defaultDiscountPct: 10,
  keyFeeInr: 0,
};

export const INITIAL_TELEGRAM_VAULT: TelegramVaultConfig = {
  enabled: false,
  mode: 'bot_vault',
  botToken: '',
  botUsername: 'BlackXeraDeliveryBot',
  vaultChatId: '-100',
  defaultMessageIds: '2,3',
  ownerSavedNote:
    'Forward your TData zips, bot source files, and setup guides from Saved Messages into your Private Vault Channel once, then paste those Message IDs here for zero-ban automatic delivery.',
};

export const INITIAL_USERS_LIST: StoreUser[] = [
  {
    id: 'usr-demo',
    name: 'Vinit Godara',
    email: 'demo@blackxera.store',
    balanceInr: 250,
    resellerDiscountPct: 10,
    frozen: false,
    joinedAt: 'Today',
  },
];

export const INITIAL_TICKETS: SupportTicket[] = [
  {
    id: 'TKT-101',
    userEmail: 'demo@blackxera.store',
    subject: 'Welcome & Instant Support',
    status: 'open',
    createdAt: 'Today',
    messages: [
      {
        sender: 'admin',
        text: 'Welcome to BlackXera.Store. Ask any question about TG accounts, OTP routes, or UPI deposits here.',
        time: '10:00 AM',
      },
    ],
  },
];

export const TG_ACCOUNTS_CATALOG: TgAccountProduct[] = [
  {
    id: 'tg-in-push',
    title: 'India +91 Pushing TG Account',
    country: 'India',
    countryCode: '+91',
    tier: 'pushing',
    ageLabel: '2–4 Months Aged',
    priceInr: 28,
    stock: 142,
    deliveryFormat: 'TData + Session JSON',
    twoFaEnabled: true,
  },
  {
    id: 'tg-ru-aged',
    title: 'Russia +7 Aged Spam-Free',
    country: 'Russia',
    countryCode: '+7',
    tier: 'aged',
    ageLabel: '6+ Months Aged',
    priceInr: 22,
    stock: 318,
    deliveryFormat: 'TData + Instant OTP',
    twoFaEnabled: true,
  },
  {
    id: 'tg-id-auto',
    title: 'Indonesia +62 Fresh Autoreg',
    country: 'Indonesia',
    countryCode: '+62',
    tier: 'autoreg',
    ageLabel: '7 Days Rested',
    priceInr: 11,
    stock: 640,
    deliveryFormat: 'OTP Code + Session',
    twoFaEnabled: false,
  },
  {
    id: 'tg-us-prem',
    title: 'USA +1 Premium Verified',
    country: 'United States',
    countryCode: '+1',
    tier: 'premium',
    ageLabel: '1+ Year Aged',
    priceInr: 49,
    stock: 64,
    deliveryFormat: 'TData + 2FA Key',
    twoFaEnabled: true,
  },
  {
    id: 'tg-uk-aged',
    title: 'UK +44 High-Trust Session',
    country: 'United Kingdom',
    countryCode: '+44',
    tier: 'aged',
    ageLabel: '4 Months Aged',
    priceInr: 36,
    stock: 92,
    deliveryFormat: 'TData + Session JSON',
    twoFaEnabled: true,
  },
  {
    id: 'tg-ph-auto',
    title: 'Philippines +63 Bulk Ready',
    country: 'Philippines',
    countryCode: '+63',
    tier: 'autoreg',
    ageLabel: '14 Days Rested',
    priceInr: 14,
    stock: 410,
    deliveryFormat: 'OTP Code + Session',
    twoFaEnabled: false,
  },
];

export const OTP_APPS_LIST: OtpAppOption[] = [
  { id: 'wa', name: 'WhatsApp', category: 'messaging', basePriceInr: 16, successRate: '98.4%', popular: true },
  { id: 'tg', name: 'Telegram', category: 'messaging', basePriceInr: 14, successRate: '97.9%', popular: true },
  { id: 'ig', name: 'Instagram', category: 'social', basePriceInr: 10, successRate: '99.1%', popular: true },
  { id: 'google', name: 'Google / Gmail', category: 'social', basePriceInr: 12, successRate: '96.5%', popular: true },
  { id: 'fb', name: 'Facebook', category: 'social', basePriceInr: 10, successRate: '98.8%' },
  { id: 'x', name: 'X (Twitter)', category: 'social', basePriceInr: 13, successRate: '95.2%' },
  { id: 'discord', name: 'Discord', category: 'messaging', basePriceInr: 11, successRate: '99.0%' },
  { id: 'amazon', name: 'Amazon', category: 'shopping', basePriceInr: 15, successRate: '97.1%' },
  { id: 'flipkart', name: 'Flipkart', category: 'shopping', basePriceInr: 12, successRate: '98.0%' },
  { id: 'paypal', name: 'PayPal', category: 'finance', basePriceInr: 24, successRate: '94.8%' },
  { id: 'snap', name: 'Snapchat', category: 'social', basePriceInr: 12, successRate: '97.6%' },
  { id: 'openai', name: 'OpenAI / ChatGPT', category: 'social', basePriceInr: 18, successRate: '96.9%' },
];

export const OTP_COUNTRIES: OtpCountryRoute[] = [
  { id: 'in', name: 'India', dialCode: '+91', multiplier: 1.0, availableCount: 840 },
  { id: 'id', name: 'Indonesia', dialCode: '+62', multiplier: 0.85, availableCount: 1420 },
  { id: 'ru', name: 'Russia', dialCode: '+7', multiplier: 1.15, availableCount: 910 },
  { id: 'us', name: 'United States', dialCode: '+1', multiplier: 1.6, availableCount: 390 },
  { id: 'uk', name: 'United Kingdom', dialCode: '+44', multiplier: 1.45, availableCount: 280 },
  { id: 'vn', name: 'Vietnam', dialCode: '+84', multiplier: 0.9, availableCount: 615 },
];

export const SMM_PACKAGES: SmmPackage[] = [
  {
    id: 'smm-stars-100',
    name: 'Telegram Stars (100 Pack)',
    category: 'Telegram Stars',
    unitLabel: '100 Stars Direct',
    priceInr: 175,
    deliverySpeed: 'Instant (1–3 min)',
    inputPlaceholder: 'Enter Telegram @username',
  },
  {
    id: 'smm-stars-500',
    name: 'Telegram Stars (500 Pack)',
    category: 'Telegram Stars',
    unitLabel: '500 Stars Direct',
    priceInr: 840,
    deliverySpeed: 'Instant (1–5 min)',
    inputPlaceholder: 'Enter Telegram @username',
  },
  {
    id: 'smm-tg-members',
    name: 'TG Channel Members (Non-Drop)',
    category: 'SMM Growth',
    unitLabel: '1,000 Members',
    priceInr: 65,
    deliverySpeed: 'Starts in 5 min',
    inputPlaceholder: 'https://t.me/your_channel',
  },
  {
    id: 'smm-ig-followers',
    name: 'Instagram High-Quality Followers',
    category: 'SMM Growth',
    unitLabel: '1,000 Followers',
    priceInr: 55,
    deliverySpeed: 'Starts in 2 min',
    inputPlaceholder: 'https://instagram.com/username',
  },
  {
    id: 'dig-canva-pro',
    name: 'Canva Pro Team Invite (1 Year)',
    category: 'Digital Tools',
    unitLabel: '12 Months Access',
    priceInr: 99,
    deliverySpeed: 'Instant Invite Link',
    inputPlaceholder: 'Enter your Canva email',
  },
  {
    id: 'dig-tg-prem',
    name: 'Telegram Premium Gift (3 Months)',
    category: 'Digital Tools',
    unitLabel: '3 Months Official Gift',
    priceInr: 790,
    deliverySpeed: 'Delivered in 5 min',
    inputPlaceholder: 'Enter Telegram @username',
  },
  {
    id: 'src-web-299',
    name: 'BlackXera.Store Website Full Code & Repo',
    category: 'Source & Panels',
    unitLabel: 'React + Express + GitHub Repo',
    priceInr: 299,
    deliverySpeed: 'Instant Repo & Zip Link',
    inputPlaceholder: 'Enter Telegram @username or Chat ID',
    vaultMessageIds: '2',
  },
  {
    id: 'src-bot-250',
    name: 'Telegram Store & OTP Bot Code',
    category: 'Source & Panels',
    unitLabel: 'Full Bot Source + Setup Guide',
    priceInr: 250,
    deliverySpeed: 'Instant File Delivery',
    inputPlaceholder: 'Enter Telegram @username or Chat ID',
    vaultMessageIds: '3',
  },
  {
    id: 'src-panel-personal-450',
    name: 'Personal Private Admin Panel',
    category: 'Source & Panels',
    unitLabel: 'Full Admin + UPI + OTP/SMM Setup',
    priceInr: 450,
    deliverySpeed: 'Full Setup in 15 min',
    inputPlaceholder: 'Enter Telegram @username or Chat ID',
    vaultMessageIds: '4',
  },
  {
    id: 'src-panel-normal-230',
    name: 'Normal Store & Reseller Panel',
    category: 'Source & Panels',
    unitLabel: 'Standard Panel Access + Ready UI',
    priceInr: 230,
    deliverySpeed: 'Instant Access',
    inputPlaceholder: 'Enter Telegram @username or Chat ID',
    vaultMessageIds: '5',
  },
];
