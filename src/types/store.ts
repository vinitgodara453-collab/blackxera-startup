export type StoreTab =
  | 'overview'
  | 'tg'
  | 'otp'
  | 'smm'
  | 'setup'
  | 'seller'
  | 'wallet'
  | 'admin';

export type TgTier = 'pushing' | 'aged' | 'premium' | 'autoreg';

export interface TgAccountProduct {
  id: string;
  title: string;
  country: string;
  countryCode: string;
  tier: TgTier;
  ageLabel: string;
  priceInr: number;
  stock: number;
  deliveryFormat: string;
  twoFaEnabled: boolean;
  vaultMessageIds?: string;
}

export interface OtpAppOption {
  id: string;
  name: string;
  category: 'messaging' | 'social' | 'finance' | 'shopping';
  basePriceInr: number;
  successRate: string;
  popular?: boolean;
}

export interface OtpCountryRoute {
  id: string;
  name: string;
  dialCode: string;
  multiplier: number;
  availableCount: number;
}

export interface SmmPackage {
  id: string;
  name: string;
  category: 'Telegram Stars' | 'SMM Growth' | 'Digital Tools' | 'Source & Panels';
  unitLabel: string;
  priceInr: number;
  deliverySpeed: string;
  inputPlaceholder: string;
  vaultMessageIds?: string;
}

export interface StoreUser {
  id: string;
  name: string;
  email: string;
  telegramId?: string;
  balanceInr: number;
  resellerApiKey?: string;
  resellerDiscountPct?: number;
  frozen?: boolean;
  joinedAt: string;
}

export interface StoreOrder {
  id: string;
  type: 'TG Account' | 'App OTP' | 'Digital / SMM';
  title: string;
  detail: string;
  amountInr: number;
  status: 'delivered' | 'waiting_otp' | 'completed';
  credential?: string;
  otpCode?: string;
  phoneNumber?: string;
  buyerTelegramId?: string;
  telegramDeliveryStatus?: 'sent' | 'claim_link' | 'pending' | 'failed';
  telegramClaimUrl?: string;
  telegramNotice?: string;
  createdAt: string;
}

export interface WalletDeposit {
  id: string;
  userEmail: string;
  amountInr: number;
  utr: string;
  status: 'credited' | 'pending' | 'rejected';
  createdAt: string;
}

export interface RedeemCode {
  id: string;
  code: string;
  amountInr: number;
  usesLeft: number;
  active: boolean;
}

export interface TicketMessage {
  sender: 'user' | 'admin';
  text: string;
  time: string;
}

export interface SupportTicket {
  id: string;
  userEmail: string;
  subject: string;
  status: 'open' | 'resolved';
  messages: TicketMessage[];
  createdAt: string;
}

export interface SmmApiProviderConfig {
  providerName: string;
  apiUrl: string;
  apiKey: string;
  connected: boolean;
}

export interface OtpProviderConfig {
  providerName: string;
  apiUrl: string;
  apiKey: string;
  server1Enabled: boolean;
  server2Enabled: boolean;
  server3Enabled: boolean;
}

export interface ResellerApiSettings {
  enabled: boolean;
  defaultDiscountPct: number;
  keyFeeInr: number;
}

export interface TelegramVaultConfig {
  enabled: boolean;
  mode: 'bot_vault' | 'saved_messages_userbot';
  botToken: string;
  botUsername: string;
  vaultChatId: string;
  defaultMessageIds: string;
  ownerSavedNote: string;
}

export interface StoreConfig {
  storeName: string;
  upiId: string;
  minDepositInr: number;
  autoApproveDeposits: boolean;
  maintenanceMode: boolean;
  broadcastBanner: string;
  adminPassword: string;
  fampayImapEmail: string;
  bharatPeMerchantId: string;
  supportTelegram: string;
  channelTelegram: string;
}
