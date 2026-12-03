import React, { useState } from 'react';
import {
  ArrowRight,
  Send,
  MessageSquare,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import heroObsidianImg from '../../assets/images/hero_obsidian_aura_1796015080428.jpg';
import bannerFeedImg from '../../assets/images/banner_inventory_feed_1796015080853.jpg';
import { StoreTab, StoreUser } from '../../types/store';

interface StoreHomeViewProps {
  storeName: string;
  user: StoreUser | null;
  onNavigateTab: (tab: StoreTab, presetOtpApp?: string) => void;
  onOpenAuth: (mode: 'register' | 'login') => void;
}

export const StoreHomeView: React.FC<StoreHomeViewProps> = ({
  storeName,
  user,
  onNavigateTab,
  onOpenAuth,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  const serviceCards: {
    id: string;
    kicker: string;
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    iconTone: string;
    targetTab: StoreTab;
    presetApp?: string;
  }[] = [
    {
      id: 'svc-tg',
      kicker: 'Server 1 · Ready-made',
      title: 'TG Accounts',
      description:
        'Verified Telegram accounts across regions with instant credential delivery.',
      icon: Send,
      iconTone: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
      targetTab: 'tg',
    },
    {
      id: 'svc-wa',
      kicker: 'Server 2 · Fresh OTP',
      title: 'WhatsApp Numbers',
      description:
        'Clean numbers ready for immediate WhatsApp activation and live OTP polling.',
      icon: MessageSquare,
      iconTone: 'bg-sky-500/15 border-sky-500/30 text-sky-400',
      targetTab: 'otp',
      presetApp: 'wa',
    },
    {
      id: 'svc-otp',
      kicker: 'Server 3 · 100+ apps',
      title: 'All App OTP',
      description:
        'Fast verification numbers for Instagram, Gmail, Facebook, and global platforms.',
      icon: ShieldCheck,
      iconTone: 'bg-violet-500/15 border-violet-500/30 text-violet-400',
      targetTab: 'otp',
    },
    {
      id: 'svc-smm',
      kicker: 'Instant fulfillment',
      title: 'Digital & SMM Shop',
      description:
        'Subscriptions, creative tools, and social media growth services from one wallet.',
      icon: ShoppingBag,
      iconTone: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
      targetTab: 'smm',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Showcase with Dark Obsidian Architectural Backdrop */}
      <section className="relative overflow-hidden rounded-2xl border border-zinc-800/80 bg-[#0A0A0D]">
        {!heroImgFailed ? (
          <img
            src={heroObsidianImg}
            alt="Obsidian atmospheric digital marketplace backdrop"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#060608] via-[#0D1311] to-[#060608]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#060608] via-[#060608]/90 to-[#060608]/45" />

        <div className="relative z-10 px-6 py-10 sm:px-10 sm:py-14 max-w-3xl">
          <p className="text-xs sm:text-sm font-medium text-emerald-400 tracking-wide">
            Instant OTP · Telegram accounts · Digital &amp; SMM services
          </p>

          <h1
            className="font-display mt-3 font-bold tracking-tight text-zinc-100 leading-[1.08]"
            style={{ fontSize: 'clamp(2.1rem, 4.5vw, 3.6rem)', textWrap: 'balance' }}
          >
            Accounts, <span className="text-emerald-400">OTP verification</span>, and digital services in one place.
          </h1>

          <p className="mt-4 text-sm sm:text-base text-zinc-300 leading-relaxed max-w-2xl">
            Purchase ready-made Telegram accounts, fresh WhatsApp numbers, multi-app OTP activations, and SMM packages directly from a unified wallet.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {user ? (
              <button
                type="button"
                onClick={() => onNavigateTab('tg')}
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm py-3 px-6 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <span>Browse Inventory</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm py-3 px-6 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex items-center justify-center bg-[#121318] hover:bg-zinc-800 border border-zinc-700/80 text-zinc-100 font-semibold text-sm py-3 px-6 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Sign In</span>
                </button>
              </>
            )}
          </div>

          <div className="mt-9 pt-7 border-t border-zinc-800/80 grid grid-cols-3 gap-4 sm:gap-8 max-w-lg">
            <div>
              <div className="font-display text-xl sm:text-2xl font-bold text-zinc-100 tabular-nums">
                100+
              </div>
              <div className="text-xs text-zinc-400 mt-0.5">Supported apps</div>
            </div>
            <div>
              <div className="font-display text-xl sm:text-2xl font-bold text-zinc-100 tabular-nums">
                150+
              </div>
              <div className="text-xs text-zinc-400 mt-0.5">Global countries</div>
            </div>
            <div>
              <div className="font-display text-xl sm:text-2xl font-bold text-emerald-400 tabular-nums">
                ₹100
              </div>
              <div className="text-xs text-zinc-400 mt-0.5">Minimum deposit</div>
            </div>
          </div>
        </div>
      </section>

      {/* Wide Promotional Feed Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-zinc-800/80 bg-[#0B0C10]">
        {!bannerImgFailed ? (
          <img
            src={bannerFeedImg}
            alt="Global digital inventory and real-time OTP delivery banner"
            referrerPolicy="no-referrer"
            onError={() => setBannerImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-70"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B1210] via-[#10161D] to-[#0B0C10]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#060608]/95 via-[#060608]/80 to-[#060608]/45" />

        <div className="relative z-10 px-6 py-7 sm:px-8 sm:py-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-medium text-emerald-400">
              {storeName} · Live Marketplace Feed
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-100 tracking-tight">
              Instant global inventory &amp; OTP delivery
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Real-time stock across Pushing, Premium &amp; Autoreg TG accounts plus 100+ app OTP routes.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span>Instant OTP</span>
              <span aria-hidden="true">·</span>
              <span>Auto UPI Deposit</span>
              <span aria-hidden="true">·</span>
              <span>24/7 Live Stock</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('setup')}
              className="inline-flex items-center gap-2 bg-[#121318] hover:bg-zinc-800 border border-zinc-700/80 text-zinc-100 font-semibold text-sm py-2.5 px-5 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <span>Seller Setup Hub</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('otp')}
              className="inline-flex items-center gap-2 bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-sm py-2.5 px-5 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <span>Start Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 2x2 Primary Service Grid */}
      <section aria-label="Core Services" className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {serviceCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigateTab(card.targetTab, card.presetApp)}
              className="group text-left bg-[#0D0E12] hover:bg-[#12141A] border border-zinc-800/90 hover:border-zinc-700 rounded-2xl p-6 transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-5 ${card.iconTone}`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div className="text-xs font-medium text-zinc-400">{card.kicker}</div>
                <h3 className="font-display text-lg font-bold text-zinc-100 mt-1">
                  {card.title}
                </h3>
                <p className="text-sm text-zinc-400 leading-relaxed mt-2">
                  {card.description}
                </p>
              </div>

              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 group-hover:text-emerald-300 transition-colors">
                <span>Get started</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
};
