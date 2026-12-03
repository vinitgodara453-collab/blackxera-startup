export type ApiCategory =
  | 'number'
  | 'vehicle'
  | 'email'
  | 'whatsapp'
  | 'social'
  | 'custom';

export type KeyStatus = 'active' | 'paused' | 'expired';

export interface ApiKeyRecord {
  id: string;
  key: string;
  label: string;
  category: ApiCategory;
  customApiId?: string;
  rateLimitPerDay: number; // 0 = unlimited
  usedToday: number;
  totalRequests: number;
  expiresAt: number | null; // Unix ms timestamp, null = lifetime
  status: KeyStatus;
  createdAt: number;
}

export interface CustomApiEndpoint {
  id: string;
  name: string;
  category: ApiCategory;
  targetUrl: string;
  method: 'GET' | 'POST';
  active: boolean;
  createdAt: number;
}

export interface HubSettings {
  brandName: string;
  ownerHandle: string;
  telegramUrl: string;
  masterPassword: string;
  maintenanceMode: boolean;
  publicLookupEnabled: boolean;
}

export interface EndpointTestResult {
  ok: boolean;
  status: number;
  latencyMs: number;
  url: string;
  payload: unknown;
  testedAt: string;
}
