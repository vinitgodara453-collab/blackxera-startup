import React, { useState } from 'react';
import { ShoppingBag, Star, Sparkles, ArrowRight, Code2 } from 'lucide-react';
import { SmmPackage } from '../../types/store';

interface SmmShopViewProps {
  packages: SmmPackage[];
  onPurchasePackage: (pkg: SmmPackage, targetInput: string) => void;
}

export const SmmShopView: React.FC<SmmShopViewProps> = ({
  packages,
  onPurchasePackage,
}) => {
  const [category, setCategory] = useState<string>('All');
  const [inputs, setInputs] = useState<Record<string, string>>({});

  const categories = ['All', 'Source & Panels', 'Telegram Stars', 'SMM Growth', 'Digital Tools'];
  const filtered = packages.filter(
    (p) => category === 'All' || p.category === category
  );

  const handleBuy = (pkg: SmmPackage) => {
    const target = (inputs[pkg.id] || '').trim();
    if (!target) return;
    onPurchasePackage(pkg, target);
    setInputs((prev) => ({ ...prev, [pkg.id]: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div>
          <div className="text-xs font-medium text-emerald-400">
            Instant Fulfillment
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-100 mt-1">
            Digital &amp; SMM Shop
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Telegram Stars, channel members, source code packages, panels, and social growth from one unified wallet.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0D0E12] border border-zinc-800 rounded-xl overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((pkg) => (
          <div
            key={pkg.id}
            className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-5 flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-zinc-400 mb-3">
                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                  {pkg.category === 'Telegram Stars' ? (
                    <Star className="w-3.5 h-3.5" />
                  ) : pkg.category === 'Digital Tools' ? (
                    <Sparkles className="w-3.5 h-3.5" />
                  ) : pkg.category === 'Source & Panels' ? (
                    <Code2 className="w-3.5 h-3.5" />
                  ) : (
                    <ShoppingBag className="w-3.5 h-3.5" />
                  )}
                  <span>{pkg.category}</span>
                </span>
                <span>{pkg.deliverySpeed}</span>
              </div>

              <h3 className="font-display text-base font-bold text-zinc-100">
                {pkg.name}
              </h3>
              <p className="text-xs text-zinc-400 mt-1">{pkg.unitLabel}</p>
            </div>

            <div className="space-y-3 pt-2 border-t border-zinc-800/80">
              <input
                type="text"
                value={inputs[pkg.id] || ''}
                onChange={(e) =>
                  setInputs((prev) => ({ ...prev, [pkg.id]: e.target.value }))
                }
                placeholder={pkg.inputPlaceholder}
                className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
              />

              <div className="flex items-center justify-between gap-3">
                <div className="font-display text-xl font-bold text-zinc-100 tabular-nums">
                  ₹{pkg.priceInr}
                </div>
                <button
                  type="button"
                  onClick={() => handleBuy(pkg)}
                  disabled={!(inputs[pkg.id] || '').trim()}
                  className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed text-zinc-950 font-semibold text-xs py-2.5 px-4 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Order Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
