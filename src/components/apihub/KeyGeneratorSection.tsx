import React, { useState } from 'react';
import { Plus, KeyRound, Sparkles } from 'lucide-react';
import { ApiCategory, ApiKeyRecord, CustomApiEndpoint } from '../../types/apihub';

interface KeyGeneratorSectionProps {
  customApis: CustomApiEndpoint[];
  onGenerateKey: (record: ApiKeyRecord) => void;
}

const CATEGORIES: { value: ApiCategory; label: string }[] = [
  { value: 'number', label: 'Number Lookup' },
  { value: 'vehicle', label: 'Vehicle RC Info' },
  { value: 'email', label: 'Email Lookup' },
  { value: 'whatsapp', label: 'WhatsApp Check' },
  { value: 'social', label: 'Social OSINT' },
  { value: 'custom', label: 'Custom Endpoint' },
];

export const KeyGeneratorSection: React.FC<KeyGeneratorSectionProps> = ({
  customApis,
  onGenerateKey,
}) => {
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState<ApiCategory>('number');
  const [customApiId, setCustomApiId] = useState<string>('');
  const [rateLimit, setRateLimit] = useState<string>('1000');
  const [expiryDays, setExpiryDays] = useState<string>('30');
  const [customKeyInput, setCustomKeyInput] = useState('');

  const buildRandomKey = (prefix: string) => {
    const chars = 'abcdef0123456789';
    let out = `${prefix}_`;
    for (let i = 0; i < 14; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    const daysNum = parseInt(expiryDays, 10);
    const expiresAt = daysNum > 0 ? now + daysNum * 86400000 : null;
    const keyValue =
      customKeyInput.trim() || buildRandomKey(`xera_${category.slice(0, 3)}`);

    const newKey: ApiKeyRecord = {
      id: `key-${now}`,
      key: keyValue,
      label: label.trim() || `${category.toUpperCase()} Client`,
      category,
      customApiId: customApiId || undefined,
      rateLimitPerDay: parseInt(rateLimit, 10) || 0,
      usedToday: 0,
      totalRequests: 0,
      expiresAt,
      status: 'active',
      createdAt: now,
    };

    onGenerateKey(newKey);
    setLabel('');
    setCustomKeyInput('');
  };

  return (
    <section className="bg-[#141418] border border-zinc-800/90 rounded-xl p-6">
      <div className="flex items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-2.5">
          <KeyRound className="w-5 h-5 text-amber-400" />
          <h2 className="font-display text-lg font-semibold text-zinc-100">
            Generate New API Key
          </h2>
        </div>
        <span className="text-xs text-zinc-500">Instant Gateway Provisioning</span>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            Client / Key Label
          </label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Telegram OTP Bot"
            className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none transition-colors"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            Service Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ApiCategory)}
            className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 focus:outline-none transition-colors"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            Linked Upstream API (Optional)
          </label>
          <select
            value={customApiId}
            onChange={(e) => setCustomApiId(e.target.value)}
            className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 focus:outline-none transition-colors"
          >
            <option value="">Built-in Gateway Response</option>
            {customApis.map((api) => (
              <option key={api.id} value={api.id}>
                {api.name} ({api.category})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            Daily Rate Limit
          </label>
          <select
            value={rateLimit}
            onChange={(e) => setRateLimit(e.target.value)}
            className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 focus:outline-none transition-colors"
          >
            <option value="250">250 req / day</option>
            <option value="1000">1,000 req / day</option>
            <option value="5000">5,000 req / day</option>
            <option value="25000">25,000 req / day</option>
            <option value="0">Unlimited</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            Validity Duration
          </label>
          <select
            value={expiryDays}
            onChange={(e) => setExpiryDays(e.target.value)}
            className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 focus:outline-none transition-colors"
          >
            <option value="1">1 Day Trial</option>
            <option value="7">7 Days</option>
            <option value="30">30 Days</option>
            <option value="90">90 Days</option>
            <option value="0">Lifetime (No Expiry)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            Custom Key Token (Optional)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={customKeyInput}
              onChange={(e) => setCustomKeyInput(e.target.value)}
              placeholder="Auto-generated if blank"
              className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg px-3.5 py-2.5 text-sm font-mono text-zinc-100 placeholder:text-zinc-600 focus:outline-none transition-colors"
            />
            <button
              type="button"
              onClick={() => setCustomKeyInput(buildRandomKey('xera'))}
              title="Pre-fill random key"
              className="px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg transition-colors shrink-0"
            >
              <Sparkles className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="md:col-span-3 pt-1">
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm py-2.5 px-5 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Generate API Key</span>
          </button>
        </div>
      </form>
    </section>
  );
};
