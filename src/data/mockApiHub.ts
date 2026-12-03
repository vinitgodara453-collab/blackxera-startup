import { ApiKeyRecord, CustomApiEndpoint, HubSettings } from '../types/apihub';

const NOW = Date.now();
const DAY = 86400000;

export const DEFAULT_HUB_SETTINGS: HubSettings = {
  brandName: 'Xera API Hub',
  ownerHandle: '@BLACKXERA',
  telegramUrl: 'https://t.me/BLACKXERA',
  masterPassword: 'admin123',
  maintenanceMode: false,
  publicLookupEnabled: true,
};

export const INITIAL_CUSTOM_APIS: CustomApiEndpoint[] = [
  {
    id: 'capi-num-1',
    name: 'Global Carrier Validator',
    category: 'number',
    targetUrl: 'https://httpbin.org/anything?service=number&q={query}',
    method: 'GET',
    active: true,
    createdAt: NOW - 5 * DAY,
  },
  {
    id: 'capi-veh-1',
    name: 'RTO Fleet Registry Proxy',
    category: 'vehicle',
    targetUrl: 'https://httpbin.org/anything?service=vehicle&rc={query}',
    method: 'GET',
    active: true,
    createdAt: NOW - 3 * DAY,
  },
  {
    id: 'capi-mail-1',
    name: 'MX & Domain Inspector',
    category: 'email',
    targetUrl: 'https://httpbin.org/anything?service=email&addr={query}',
    method: 'GET',
    active: true,
    createdAt: NOW - 2 * DAY,
  },
];

export const INITIAL_API_KEYS: ApiKeyRecord[] = [
  {
    id: 'key-101',
    key: 'xera_live_98a4f2c10e77',
    label: 'Telegram Bot Production',
    category: 'number',
    customApiId: 'capi-num-1',
    rateLimitPerDay: 5000,
    usedToday: 412,
    totalRequests: 14820,
    expiresAt: NOW + 25 * DAY,
    status: 'active',
    createdAt: NOW - 12 * DAY,
  },
  {
    id: 'key-102',
    key: 'xera_veh_31b8d44a901c',
    label: 'Partner Fleet Portal',
    category: 'vehicle',
    customApiId: 'capi-veh-1',
    rateLimitPerDay: 1000,
    usedToday: 184,
    totalRequests: 6340,
    expiresAt: NOW + 14 * DAY,
    status: 'active',
    createdAt: NOW - 8 * DAY,
  },
  {
    id: 'key-103',
    key: 'xera_mail_77c129e0b532',
    label: 'Signup Anti-Fraud Hook',
    category: 'email',
    customApiId: 'capi-mail-1',
    rateLimitPerDay: 2500,
    usedToday: 91,
    totalRequests: 3190,
    expiresAt: null,
    status: 'active',
    createdAt: NOW - 6 * DAY,
  },
  {
    id: 'key-104',
    key: 'xera_wa_55e910f3a812',
    label: 'WhatsApp Checker Client',
    category: 'whatsapp',
    rateLimitPerDay: 500,
    usedToday: 500,
    totalRequests: 2410,
    expiresAt: NOW - 2 * DAY,
    status: 'expired',
    createdAt: NOW - 32 * DAY,
  },
];
