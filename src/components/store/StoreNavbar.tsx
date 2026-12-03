import React from 'react';
import { Send, Wallet, ArrowRight } from 'lucide-react';
import { StoreTab, StoreUser } from '../../types/store';

interface StoreNavbarProps {
  storeName: string;
  activeTab: StoreTab;
  user: StoreUser | null;
  onSelectTab: (tab: StoreTab) => void;
  onOpenAuth: () => void;
}

export const StoreNavbar: React.FC<StoreNavbarProps> = ({
  storeName,
  activeTab,
  user,
  onSelectTab,
  onOpenAuth,
}) => {
  const navLinks: { id: StoreTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'tg', label: 'TG Accounts' },
    { id: 'otp', label: 'App OTP' },
    { id: 'smm', label: 'SMM Shop' },
    { id: 'setup', label: 'Setup Hub' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#060608]/90 backdrop-blur-md border-b border-zinc-800/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('overview')}
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 group"
        >
          <span className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 group-hover:bg-emerald-500/20 transition-colors">
            <Send className="w-4 h-4" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-zinc-100">
            {storeName}
          </span>
        </button>

        {/* Zone 2: 5 Single-line Nav Links */}
        <nav className="hidden md:flex items-center gap-7">
          {navLinks.map((item) => {
            const active =
              activeTab === item.id ||
              (item.id === 'setup' && activeTab === 'seller');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`text-sm font-medium py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-emerald-400 border-emerald-500'
                    : 'text-zinc-400 border-transparent hover:text-zinc-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => onSelectTab('wallet')}
              className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs sm:text-sm py-2 px-4 rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <span>Wallet · ₹{user.balanceInr}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs sm:text-sm py-2 px-4 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          )}
        </div>
      </div>

      {/* Compact Mobile Nav Strip */}
      <div className="md:hidden border-t border-zinc-800/70 px-4 py-1.5 flex items-center justify-between gap-2 overflow-x-auto">
        {navLinks.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`text-xs font-medium px-3 py-1.5 rounded-md whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {item.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onSelectTab('wallet')}
          className={`text-xs font-medium px-3 py-1.5 rounded-md whitespace-nowrap shrink-0 transition-colors ${
            activeTab === 'wallet'
              ? 'bg-emerald-500/15 text-emerald-400'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Wallet
        </button>
      </div>
    </header>
  );
};
