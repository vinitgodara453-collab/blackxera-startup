import React, { useState } from 'react';
import { ShieldCheck, Globe, ShoppingCart, Search } from 'lucide-react';
import { TgAccountProduct, TgTier } from '../../types/store';

interface TgAccountsViewProps {
  catalog: TgAccountProduct[];
  onPurchaseAccount: (item: TgAccountProduct) => void;
}

export const TgAccountsView: React.FC<TgAccountsViewProps> = ({
  catalog,
  onPurchaseAccount,
}) => {
  const [tierFilter, setTierFilter] = useState<'all' | TgTier>('all');
  const [search, setSearch] = useState('');

  const filtered = catalog.filter((acc) => {
    const matchesTier = tierFilter === 'all' || acc.tier === tierFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      acc.title.toLowerCase().includes(q) ||
      acc.country.toLowerCase().includes(q) ||
      acc.countryCode.includes(q);
    return matchesTier && matchesSearch;
  });

  const tiers: { id: 'all' | TgTier; label: string }[] = [
    { id: 'all', label: 'All Tiers' },
    { id: 'pushing', label: 'Pushing' },
    { id: 'aged', label: 'Aged' },
    { id: 'premium', label: 'Premium' },
    { id: 'autoreg', label: 'Autoreg' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div>
          <div className="text-xs font-medium text-emerald-400">Server 1 · Ready-made</div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-100 mt-1">
            Verified Telegram Accounts
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Instant TData, Session JSON, and OTP login access directly into your orders tab.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search country or +code..."
              className="w-full sm:w-56 bg-[#0D0E12] border border-zinc-800 focus:border-emerald-500 rounded-xl pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#0D0E12] border border-zinc-800 rounded-xl overflow-x-auto">
            {tiers.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTierFilter(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  tierFilter === t.id
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-10 text-center text-sm text-zinc-500">
          No Telegram account batches match your search filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-[#0D0E12] border border-zinc-800/90 hover:border-zinc-700 rounded-2xl p-5 flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-zinc-400 mb-3">
                  <span className="inline-flex items-center gap-1.5 font-medium text-zinc-300">
                    <Globe className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{item.country}</span>
                    <span className="font-mono text-zinc-500">{item.countryCode}</span>
                  </span>
                  <span className="font-mono tabular-nums text-emerald-400">
                    {item.stock} in stock
                  </span>
                </div>

                <h3 className="font-display text-base font-bold text-zinc-100">
                  {item.title}
                </h3>

                <div className="mt-3 space-y-1.5 text-xs text-zinc-400">
                  <div className="flex items-center justify-between">
                    <span>Account Age</span>
                    <span className="text-zinc-200 font-medium">{item.ageLabel}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Format</span>
                    <span className="text-zinc-200 font-mono">{item.deliveryFormat}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>2FA Protection</span>
                    <span className="inline-flex items-center gap-1 text-zinc-200">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{item.twoFaEnabled ? 'Included' : 'Clean Fresh'}</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-zinc-800/80 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-zinc-500">Per Account</div>
                  <div className="font-display text-xl font-bold text-zinc-100 tabular-nums">
                    ₹{item.priceInr}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={item.stock <= 0}
                  onClick={() => onPurchaseAccount(item)}
                  className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed text-zinc-950 font-semibold text-xs py-2.5 px-4 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>{item.stock > 0 ? 'Buy Account' : 'Out of Stock'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
