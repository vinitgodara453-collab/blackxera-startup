import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  HelpCircle,
  Layers,
  Lock,
  RefreshCw,
  Rocket,
  Send,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import heroBlackImg from './assets/images/startup_black_hero_1796316667975.jpg';
import {
  AppBrandId,
  RealAppIcon,
} from './components/startup/RealAppIcons';
import {
  DEFAULT_STARTUP_OWNER,
  STARTUP_APPS_CATALOG,
  StartupOwnerConfig,
} from './data/startupAppsCatalog';
import {
  buildCompleteStartupTelegramText,
  isOwnerAdminGmail,
} from './data/startupPanelsCatalog';
import {
  STARTUP_BOT_SCRIPTS_CATALOG,
  buildAllBotCodesBundleText,
} from './data/startupBotCodesCatalog';
import {
  StartupCheckoutModal,
  StartupOrderReceipt,
} from './components/startup/StartupCheckoutModal';
import { OwnerDeliveryPanel } from './components/startup/OwnerDeliveryPanel';
import {
  GmailAuthModal,
  ServerPurchaseOrder,
  StartupUserSession,
} from './components/startup/GmailAuthModal';

type PlaybookViewTab = 'real' | 'panel' | 'accounts' | 'margin';

const STORAGE_OWNER = 'bx_startup_owner_v2';
const STORAGE_ORDERS = 'bx_startup_orders_v1';
const STORAGE_USER = 'bx_startup_gmail_user_v1';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const [ownerConfig, setOwnerConfig] = useState<StartupOwnerConfig>(() => {
    const saved = readStorage(STORAGE_OWNER, DEFAULT_STARTUP_OWNER);
    if (saved.botUsername === 'BlackXeraDeliveryBot') {
      return { ...saved, botUsername: '' };
    }
    return saved;
  });
  const [orders, setOrders] = useState<StartupOrderReceipt[]>(() =>
    readStorage(STORAGE_ORDERS, [])
  );
  const [currentUser, setCurrentUser] = useState<StartupUserSession | null>(() =>
    readStorage<StartupUserSession | null>(STORAGE_USER, null)
  );
  const [selectedAppId, setSelectedAppId] = useState<AppBrandId>('telegram');
  const [appSubTab, setAppSubTab] = useState<PlaybookViewTab>('real');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingCheckoutAfterLogin, setPendingCheckoutAfterLogin] = useState(false);
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openBotScriptId, setOpenBotScriptId] = useState<string | null>(null);

  // Per-app live margin calculator overrides
  const activeApp =
    STARTUP_APPS_CATALOG.find((a) => a.id === selectedAppId) ||
    STARTUP_APPS_CATALOG[0];

  const [calcQty, setCalcQty] = useState(1000);
  const [calcBuy, setCalcBuy] = useState(activeApp.buyCostPer1K);
  const [calcSell, setCalcSell] = useState(activeApp.sellPricePer1K);

  useEffect(() => {
    setCalcBuy(activeApp.buyCostPer1K);
    setCalcSell(activeApp.sellPricePer1K);
  }, [activeApp]);

  useEffect(() => {
    fetch('/api/startup/public-bot')
      .then((r) => r.json())
      .then((d: { ok?: boolean; botUsername?: string }) => {
        if (d.ok && d.botUsername) {
          setOwnerConfig((prev) =>
            prev.botUsername === d.botUsername
              ? prev
              : { ...prev, botUsername: d.botUsername! }
          );
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_OWNER, JSON.stringify(ownerConfig));
      localStorage.setItem(STORAGE_ORDERS, JSON.stringify(orders));
      if (currentUser) {
        localStorage.setItem(STORAGE_USER, JSON.stringify(currentUser));
      } else {
        localStorage.removeItem(STORAGE_USER);
      }
    } catch {
      // ignore storage errors
    }
  }, [ownerConfig, orders, currentUser]);

  const openCheckoutWithGmailCheck = () => {
    if (!currentUser) {
      setPendingCheckoutAfterLogin(true);
      setAuthModalOpen(true);
      return;
    }
    setCheckoutOpen(true);
  };

  const handleGmailAuthSuccess = (
    user: StartupUserSession,
    serverOrders?: ServerPurchaseOrder[],
    hasBotActivation?: boolean
  ) => {
    setCurrentUser(user);
    if (Array.isArray(serverOrders) && serverOrders.length > 0) {
      setOrders((prev) => {
        const map = new Map<string, StartupOrderReceipt>();
        for (const so of serverOrders) {
          map.set(so.orderId, {
            orderId: so.orderId,
            buyerName: so.buyerName,
            buyerGmail: so.buyerGmail,
            buyerTelegram: so.buyerTelegram,
            appFocus: so.appFocus,
            utr: so.utr,
            amountInr: so.amountInr,
            status: so.status,
            deliveredDirect: so.deliveredDirect,
            claimDeepLink: so.claimDeepLink,
            deliveredKitText: so.deliveredKitText,
            statusMessage: 'Synced from your Gmail account.',
            createdAt: so.createdAt,
            timestamp: so.timestamp,
          });
        }
        for (const lo of prev) {
          if (!map.has(lo.orderId)) map.set(lo.orderId, lo);
        }
        return Array.from(map.values());
      });
    }
    if (!hasBotActivation) {
      setAuthModalOpen(false);
      if (pendingCheckoutAfterLogin) {
        setPendingCheckoutAfterLogin(false);
        setCheckoutOpen(true);
      }
    }
  };

  const verifiedOrders = orders.filter((o) => o.status === 'verified');
  const pendingOrders = orders.filter((o) => o.status === 'pending');
  const unlocked = verifiedOrders.length > 0;
  const isOwnerAdmin = Boolean(
    currentUser && (currentUser.isAdmin || isOwnerAdminGmail(currentUser.gmail))
  );
  const price = ownerConfig.startupPriceInr || 200;
  const [checkingPendingId, setCheckingPendingId] = useState<string | null>(null);

  const refreshOrderStatus = async (orderId: string) => {
    setCheckingPendingId(orderId);
    try {
      const res = await fetch(
        `/api/startup/order-status?orderId=${encodeURIComponent(orderId)}`
      );
      const data = (await res.json()) as {
        ok?: boolean;
        order?: StartupOrderReceipt;
      };
      if (data.ok && data.order) {
        setOrders((prev) =>
          prev.map((o) =>
            o.orderId === orderId
              ? {
                  ...data.order!,
                  statusMessage:
                    data.order!.status === 'verified'
                      ? 'Payment verified!'
                      : 'Waiting for payment confirmation.',
                }
              : o
          )
        );
      }
    } catch {
      // ignore offline
    } finally {
      setCheckingPendingId(null);
    }
  };

  const costTotal = Math.round((calcQty / 1000) * calcBuy * 100) / 100;
  const sellTotal = Math.round((calcQty / 1000) * calcSell * 100) / 100;
  const profitTotal = Math.round((sellTotal - costTotal) * 100) / 100;

  const copySnippet = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1600);
  };

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const savedDispatcherSnippet = `# Saved Messages -> Buyer Auto-Forwarder (${ownerConfig.brandName})
from telethon.sync import TelegramClient
import time, requests

API_ID = 12345678
API_HASH = "YOUR_API_HASH"
STORE_API = "${typeof window !== 'undefined' ? window.location.origin : 'https://blackxera.store'}"

with TelegramClient("owner_saved", API_ID, API_HASH) as client:
    while True:
        orders = requests.get(f"{STORE_API}/api/telegram/pending-orders").json().get("orders", [])
        for o in orders:
            msg_ids = [int(x) for x in o.get("messageIds", []) if str(x).isdigit()]
            if o.get("buyerTarget") and msg_ids:
                client.forward_messages(o["buyerTarget"], msg_ids, "me")
                requests.post(f"{STORE_API}/api/telegram/ack-order", json={"orderId": o["orderId"]})
        time.sleep(5)`;

  return (
    <div className="min-h-screen bg-black text-zinc-100 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-black/90 backdrop-blur-md border-b border-zinc-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => scrollTo('top')}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <RealAppIcon brand="telegram" className="w-7 h-7 shrink-0" />
            <span className="font-display text-lg font-bold tracking-tight text-zinc-100">
              {ownerConfig.brandName}
            </span>
          </button>

          {/* Zone 2: 4 Single-line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400">
            <button
              type="button"
              onClick={() => scrollTo('top')}
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => scrollTo('apps-guide')}
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Apps Guide
            </button>
            <button
              type="button"
              onClick={() => scrollTo('startup-kit')}
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              ₹{price} Startup Kit
            </button>
            <button
              type="button"
              onClick={() => scrollTo('auto-delivery')}
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Saved Msg Delivery
            </button>
            {isOwnerAdmin && (
              <button
                type="button"
                onClick={() => setOwnerOpen(true)}
                className="hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0 text-emerald-400"
              >
                Admin Panel
              </button>
            )}
          </nav>

          {/* Zone 3: Account + Single Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            {currentUser && (
              <button
                type="button"
                onClick={() => {
                  setPendingCheckoutAfterLogin(false);
                  setAuthModalOpen(true);
                }}
                className="hidden sm:inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-emerald-400 transition-colors whitespace-nowrap"
                title={currentUser.gmail}
              >
                <RealAppIcon brand="gmail" className="w-4 h-4 shrink-0" />
                <span className="max-w-[110px] truncate">{currentUser.gmail.split('@')[0]}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (!currentUser) {
                  setPendingCheckoutAfterLogin(false);
                  setAuthModalOpen(true);
                } else {
                  setCheckoutOpen(true);
                }
              }}
              className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs sm:text-sm py-2 px-4 rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <span>
                {!currentUser
                  ? 'Gmail Sign In'
                  : unlocked
                  ? 'Kit Unlocked'
                  : `Start for ₹${price}`}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>

        {/* Compact Mobile Nav Strip */}
        <div className="md:hidden border-t border-zinc-800/70 px-4 py-1.5 flex items-center justify-between gap-2 overflow-x-auto text-xs text-zinc-400">
          <button
            type="button"
            onClick={() => scrollTo('apps-guide')}
            className="px-2 py-1 hover:text-zinc-100 whitespace-nowrap shrink-0"
          >
            Apps Guide
          </button>
          <button
            type="button"
            onClick={() => scrollTo('startup-kit')}
            className="px-2 py-1 hover:text-zinc-100 whitespace-nowrap shrink-0"
          >
            ₹{price} Kit
          </button>
          <button
            type="button"
            onClick={() => scrollTo('auto-delivery')}
            className="px-2 py-1 hover:text-zinc-100 whitespace-nowrap shrink-0"
          >
            Saved Msg
          </button>
          {isOwnerAdmin && (
            <button
              type="button"
              onClick={() => setOwnerOpen(true)}
              className="px-2 py-1 text-emerald-400 font-medium whitespace-nowrap shrink-0"
            >
              Admin Panel
            </button>
          )}
          {currentUser && (
            <button
              type="button"
              onClick={() => {
                setPendingCheckoutAfterLogin(false);
                setAuthModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 text-zinc-200 font-medium whitespace-nowrap shrink-0"
            >
              <RealAppIcon brand="gmail" className="w-3.5 h-3.5 shrink-0" />
              <span className="max-w-[90px] truncate">{currentUser.gmail.split('@')[0]}</span>
            </button>
          )}
        </div>
      </header>

      <main id="top" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-12">
        {/* SECTION 1: PURE BLACK HERO */}
        <section className="relative overflow-hidden rounded-2xl border border-zinc-800/80 bg-[#050507]">
          {!heroImgFailed ? (
            <img
              src={heroBlackImg}
              alt="Pitch black obsidian architecture backdrop"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover opacity-75"
            />
          ) : (
            <div className="absolute inset-0 bg-black" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/90 to-black/50" />

          <div className="relative z-10 px-6 py-10 sm:px-10 sm:py-14 max-w-3xl space-y-6">
            <div className="text-xs sm:text-sm font-medium text-emerald-400">
              Only ₹{price} Full Startup · Real &amp; Basic Guide for Every App
            </div>

            <h1
              className="font-display font-bold tracking-tight text-zinc-100 leading-[1.08]"
              style={{ fontSize: 'clamp(2.1rem, 4.5vw, 3.6rem)', textWrap: 'balance' }}
            >
              Apna digital selling setup start karein{' '}
              <span className="text-emerald-400">only ₹{price}</span> me.
            </h1>

            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-2xl">
              Har app ka alag step-by-step system: Telegram real aur panel members add karna, TG account panel (TData/Session/2FA) chalana, Instagram/WhatsApp/YouTube selling, aur Saved Messages se automatic buyer delivery.
            </p>

            {/* Real Brand App Icons Row */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {STARTUP_APPS_CATALOG.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => {
                    setSelectedAppId(app.id);
                    scrollTo('apps-guide');
                  }}
                  title={`${app.name} Setup`}
                  className="inline-flex items-center gap-2 bg-[#0A0B0E]/90 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 px-3 py-2 rounded-xl transition-colors"
                >
                  <RealAppIcon brand={app.id} className="w-5 h-5 shrink-0" />
                  <span className="text-xs font-medium text-zinc-200 whitespace-nowrap">
                    {app.name}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={openCheckoutWithGmailCheck}
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm py-3 px-6 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <span>Buy Full Startup Kit · ₹{price}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollTo('apps-guide')}
                className="inline-flex items-center justify-center bg-[#0C0D11] hover:bg-zinc-900 border border-zinc-800 text-zinc-100 font-semibold text-sm py-3 px-6 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore All 8 Apps</span>
              </button>
            </div>

            <div className="pt-6 border-t border-zinc-800/80 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-8 max-w-2xl">
              <div>
                <div className="font-display text-2xl font-bold text-zinc-100 tabular-nums">
                  8 Apps
                </div>
                <div className="text-xs text-zinc-400 mt-0.5">Alag-alag guides</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-emerald-400 tabular-nums">
                  ₹{price}
                </div>
                <div className="text-xs text-zinc-400 mt-0.5">Complete startup</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-zinc-100">
                  Auto TG
                </div>
                <div className="text-xs text-zinc-400 mt-0.5">Saved Msg delivery</div>
              </div>
              <div>
                <a
                  href={ownerConfig.supportTelegram}
                  target="_blank"
                  rel="noreferrer"
                  className="font-display text-lg sm:text-xl font-bold text-emerald-400 hover:underline block truncate"
                >
                  {ownerConfig.ownerHandle}
                </a>
                <div className="text-xs text-zinc-400 mt-0.5">Official Owner</div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 1B: BEGINNER 4-STEP ROADMAP (ZERO SE INCOME TAK) */}
        <section aria-label="Beginner Launch Roadmap" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-zinc-800/80 pb-4">
            <div>
              <div className="text-xs font-medium text-emerald-400">
                Bilkul Basic Se Shuru Karein
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-100 mt-1">
                Zero Se Apna Selling Business Kaise Chalayein
              </h2>
            </div>
            <span className="text-xs text-zinc-400">
              No laptop required · Phone se pura setup chalta hai
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                step: '01. Day 1 · 15 Min Setup',
                title: `₹${price} Me Full Kit Unlock`,
                desc: 'Payment karte hi sabhi 8 apps ke guides, Saved Messages delivery script aur storefront files mil jaati hain.',
                icon: Rocket,
              },
              {
                step: '02. Day 2 · Vault & UPI',
                title: 'Apna UPI & Bot Connect Karein',
                desc: 'Apne files Saved Messages / Private Channel me daalein aur apni UPI ID lagakar automatic delivery on karein.',
                icon: Send,
              },
              {
                step: '03. Day 3–4 · Pehle Buyers',
                title: 'Real Traffic & Leads Laayein',
                desc: 'Telegram cross-promo, Instagram 10-sec demo Reels aur WhatsApp Status catalog se roz genuine orders paayein.',
                icon: UserPlus,
              },
              {
                step: '04. Day 5+ · Daily Margin',
                title: 'Members, OTP & Panels Sell Karein',
                desc: 'Panel cost ₹25–₹45 per 1K par kharidkar ₹80–₹150 me sell karein aur har order par seedha profit kamayein.',
                icon: ShieldCheck,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-[#090A0D] border border-zinc-800/90 rounded-2xl p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs text-emerald-400 font-medium">
                    <span>{item.step}</span>
                    <Icon className="w-4 h-4 shrink-0" />
                  </div>
                  <h3 className="font-display text-base font-bold text-zinc-100">
                    {item.title}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 2: HAR APP KA ALAG SETUP & BASIC/REAL GUIDE */}
        <section id="apps-guide" className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-800/80 pb-4">
            <div>
              <div className="text-xs font-medium text-emerald-400">
                App-by-App Complete System
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-100 mt-1">
                Har App Ka Alag Basic &amp; Panel Setup
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                Kisi bhi real app icon par click karein aur uska Real tarika samjhein. Sare real &amp; saste wholesale panel links aur full details ₹{price} payment approve hote hi seedha aapke Telegram aur Saved Messages me bheje jaate hain.
              </p>
            </div>
          </div>

          {/* 8 Real App Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {STARTUP_APPS_CATALOG.map((app) => {
              const selected = app.id === selectedAppId;
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => setSelectedAppId(app.id)}
                  className={`flex flex-col items-center text-center gap-2.5 p-4 rounded-2xl border transition-all ${
                    selected
                      ? 'bg-[#0C0F0E] border-emerald-500/60'
                      : 'bg-[#090A0D] border-zinc-800/80 hover:border-zinc-700'
                  }`}
                >
                  <RealAppIcon brand={app.id} className="w-9 h-9 shrink-0" />
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      selected ? 'text-emerald-400' : 'text-zinc-200'
                    }`}
                  >
                    {app.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active App Dedicated Playbook Workspace */}
          <div className="bg-[#090A0D] border border-zinc-800/90 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800/80 pb-5">
              <div className="flex items-start gap-4">
                <RealAppIcon brand={activeApp.id} className="w-12 h-12 shrink-0" />
                <div>
                  <div className="text-xs text-emerald-400 font-medium">
                    {activeApp.shortTag}
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-zinc-100 mt-0.5">
                    {activeApp.name} Selling &amp; Setup Guide
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-2xl">
                    {activeApp.summary}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={openCheckoutWithGmailCheck}
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2.5 px-4 rounded-xl whitespace-nowrap shrink-0 self-start"
              >
                <span>Get {activeApp.name} + Full Kit · ₹{price}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Playbook Sub-Tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-black border border-zinc-800 rounded-xl overflow-x-auto">
              {[
                { id: 'real' as const, label: 'Real & Basic Tarika', icon: UserPlus },
                { id: 'panel' as const, label: 'Members / Panel Tarika', icon: Users },
                { id: 'accounts' as const, label: 'Account & OTP Panel Use', icon: Layers },
                { id: 'margin' as const, label: 'Margin & API Payload', icon: ShieldCheck },
              ].map((t) => {
                const Icon = t.icon;
                const active = appSubTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAppSubTab(t.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Playbook Content */}
            {appSubTab !== 'margin' ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {(appSubTab === 'real'
                  ? activeApp.realBasicSteps
                  : appSubTab === 'panel'
                  ? activeApp.panelFastSteps
                  : activeApp.accountPanelSteps
                ).map((step) => (
                  <div
                    key={step.title}
                    className="bg-black border border-zinc-800/90 rounded-2xl p-5 space-y-2"
                  >
                    <h4 className="font-display text-sm sm:text-base font-bold text-zinc-100">
                      {step.title}
                    </h4>
                    <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                      {step.detail}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 bg-black border border-zinc-800 rounded-2xl p-5 space-y-4">
                  <div className="text-sm font-bold text-zinc-100 font-display">
                    {activeApp.name} Profit Calculator ({activeApp.unitName})
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Quantity</label>
                      <input
                        type="number"
                        min={100}
                        step={100}
                        value={calcQty}
                        onChange={(e) => setCalcQty(Math.max(100, Number(e.target.value)))}
                        className="w-full bg-[#090A0D] border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Your Cost / 1K</label>
                      <input
                        type="number"
                        min={1}
                        value={calcBuy}
                        onChange={(e) => setCalcBuy(Math.max(1, Number(e.target.value)))}
                        className="w-full bg-[#090A0D] border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Sell Rate / 1K</label>
                      <input
                        type="number"
                        min={1}
                        value={calcSell}
                        onChange={(e) => setCalcSell(Math.max(1, Number(e.target.value)))}
                        className="w-full bg-[#090A0D] border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3 pt-2 border-t border-zinc-800">
                    <div>
                      <div className="text-[11px] text-zinc-500">Cost</div>
                      <div className="font-display text-lg font-bold text-zinc-200 tabular-nums">
                        ₹{costTotal}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-zinc-500">Client Pays</div>
                      <div className="font-display text-lg font-bold text-zinc-100 tabular-nums">
                        ₹{sellTotal}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-emerald-400">Net Profit</div>
                      <div className="font-display text-lg font-bold text-emerald-400 tabular-nums">
                        ₹{profitTotal}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6 bg-black border border-zinc-800 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-zinc-100 font-display">
                      Real API Request Example ({activeApp.name})
                    </span>
                    <button
                      type="button"
                      onClick={() => copySnippet('api', activeApp.sampleApiPayload)}
                      className="inline-flex items-center gap-1 text-xs text-emerald-400"
                    >
                      {copiedId === 'api' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === 'api' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="bg-[#090A0D] border border-zinc-800 rounded-xl p-3.5 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed">
                    {activeApp.sampleApiPayload}
                  </pre>
                  <div className="text-xs text-zinc-400">
                    Saved Messages Auto-Delivery IDs mapped for {activeApp.name}:{' '}
                    <span className="font-mono text-zinc-200">{activeApp.vaultMessageIds}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* SECTION 2B: PRIVATE DELIVERY GUARANTEE (PANEL LINKS SENT ONLY AFTER VERIFIED PURCHASE) */}
        <section aria-label="Verified Saved Messages Kit Delivery" className="bg-[#090A0D] border border-zinc-800/90 rounded-2xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
              <Lock className="w-3.5 h-3.5" />
              <span>Private After-Purchase Delivery · No Public Panel Leaks</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-100">
              Sare Real &amp; Saste Panels Ke Links Seedha Aapke Saved Messages Me
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Website par panel links public nahi daale gaye hain. Jaise hi aap ₹{price} pay karke payment confirm karte hain, aapko saare verified saste panels (SMM, OTP, TG Accounts) ke direct links aur har panel ko use karne ka basic guide seedha aapke Telegram aur Saved Messages me mil jata hai.
            </p>
          </div>
          <button
            type="button"
            onClick={openCheckoutWithGmailCheck}
            className="inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs sm:text-sm py-3 px-5 rounded-xl transition-colors whitespace-nowrap shrink-0 self-start md:self-center"
          >
            <span>{unlocked ? 'View / Re-Send My Kit' : `Unlock & Get in Telegram · ₹${price}`}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>

        {/* SECTION 3: WEBSITE-CONNECTED BOT AUTO-DELIVERY + ₹200 COMPLETE KIT */}
        <section id="auto-delivery" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-[#090A0D] border border-zinc-800/90 rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-3">
              <RealAppIcon brand="telegram" className="w-9 h-9 shrink-0" />
              <div>
                <div className="text-xs font-medium text-emerald-400">
                  Direct Website-Connected Bot · Zero Extra Hosting
                </div>
                <h2 className="font-display text-xl font-bold text-zinc-100">
                  Buy Karte Hi Bot Khud Client Ko Sab Kuch Kaise Bhejta Hai
                </h2>
              </div>
            </div>

            <div className="divide-y divide-zinc-800/80 text-xs sm:text-sm">
              <div className="py-3.5 space-y-1">
                <div className="font-semibold text-zinc-100">
                  Step 1: Website Admin Panel Me Apna Bot Token Add Karein (Zero Hosting)
                </div>
                <p className="text-zinc-400 leading-relaxed">
                  Alag se Termux, Python ya VPS host karne ki zaroorat nahi hai. Sirf apna <span className="text-zinc-200">@BotFather token</span> website ke Admin Panel me save karein — website khud <span className="font-mono text-emerald-400">Telegram Webhook</span> se 24/7 bot chalati hai.
                </p>
              </div>
              <div className="py-3.5 space-y-1">
                <div className="font-semibold text-zinc-100">
                  Step 2: Files Seedha Bot DM Ya Vault Channel Me Daalein
                </div>
                <p className="text-zinc-400 leading-relaxed">
                  Jo bhi panels ke links, guides, ZIP ya files client ko deni hain, wo seedha Admin Panel box me likh dein ya apne Telegram se seedha apne Bot ko forward karein — auto-save ho jayega.
                </p>
              </div>
              <div className="py-3.5 space-y-1">
                <div className="font-semibold text-zinc-100">
                  Step 3: ₹{price} Payment Approve Hote Hi Bot Client Ko Sab Bhej Deta Hai
                </div>
                <p className="text-zinc-400 leading-relaxed">
                  Jaise hi buyer ka payment approve hota hai (Auto IMAP/Webhook ya Admin Approve), website se connect Bot turant client ke Telegram DM me <span className="text-emerald-400">sabhi panel links, basic guides aur files</span> seedha bhej deta hai.
                </p>
              </div>
            </div>

            <div className="bg-black border border-zinc-800 rounded-xl p-4 space-y-2">
              <div className="text-xs font-semibold text-emerald-400">
                Direct Website Bot Highlights (No Server / Python Needed)
              </div>
              <ul className="space-y-1.5 text-xs text-zinc-300">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Buyer Bot par <span className="font-mono text-zinc-100">/start</span> dabakar seedha Bot ke andar hi <span className="text-emerald-400">6 BlackX Era bots</span> dekh sakta hai, QR scan karke ₹{price} pay &amp; UTR submit kar sakta hai.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Payment approve hote hi Bot bina kisi manual click ke saare panel links + all 6 <span className="font-mono text-zinc-100">.py</span> files &amp; setup guide client ke DM me bhej deta hai.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Card: ₹200 Complete Startup Package & Orders */}
          <div id="startup-kit" className="lg:col-span-5 bg-[#090A0D] border border-emerald-500/35 rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-emerald-400">
                  All-In-One Business Pack
                </span>
                <span className="font-display text-3xl font-bold text-zinc-100 tabular-nums">
                  ₹{price}
                </span>
              </div>

              <h3 className="font-display text-2xl font-bold text-zinc-100">
                Complete Seller Startup Bundle
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Ek baar ₹{price} pay karein aur apna pura digital selling startup aaj hi start karein:
              </p>

              <ul className="space-y-2.5 text-xs sm:text-sm text-zinc-200">
                {[
                  'All 8 Apps Step-by-Step Guide (Telegram, IG, WA, YT, FB, X, Discord, Gmail)',
                  'Real & Saste Panels ke Direct Links + Basic Setup (Sent Privately by Bot on Approve)',
                  'TG Account Panel Use Guide (TData, Session JSON, 2FA, Proxy)',
                  'Website-Connected Telegram Bot Auto-Delivery (Zero Extra Hosting Needed)',
                  'Strict ₹200 QR Payment Check + Instant Verified Telegram Delivery',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={openCheckoutWithGmailCheck}
                className="w-full inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm py-3.5 px-6 rounded-xl transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>{unlocked ? 'Buy Another / Re-Send to TG' : `Start Business Now · ₹${price}`}</span>
              </button>

              {unlocked && verifiedOrders[0] && (
                <div className="bg-black border border-emerald-500/40 rounded-xl p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-emerald-400 font-medium">
                    <span>Verified Order: {verifiedOrders[0].orderId}</span>
                    <span>{verifiedOrders[0].createdAt}</span>
                  </div>
                  <div className="text-zinc-300">
                    Buyer TG: <span className="font-mono">{verifiedOrders[0].buyerTelegram}</span>
                  </div>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {verifiedOrders[0].claimDeepLink && (
                      <a
                        href={verifiedOrders[0].claimDeepLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-400 hover:underline font-medium"
                      >
                        <span>Open Telegram Bot</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const kitTxt =
                          verifiedOrders[0].deliveredKitText ||
                          buildCompleteStartupTelegramText({
                            brandName: ownerConfig.brandName,
                            ownerHandle: ownerConfig.ownerHandle,
                            orderId: verifiedOrders[0].orderId,
                            buyerName: verifiedOrders[0].buyerName,
                            buyerGmail: verifiedOrders[0].buyerGmail,
                            buyerTelegram: verifiedOrders[0].buyerTelegram,
                            utr: verifiedOrders[0].utr,
                            amountInr: verifiedOrders[0].amountInr,
                            siteUrl:
                              typeof window !== 'undefined'
                                ? window.location.origin
                                : 'https://blackxera-startup.vercel.app',
                          });
                        const blob = new Blob([kitTxt], { type: 'text/plain' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `BlackXera_Startup_Kit_${verifiedOrders[0].orderId}.txt`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="inline-flex items-center gap-1 text-zinc-200 hover:text-emerald-400 font-medium"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download Panel Links (.txt)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const blob = new Blob([savedDispatcherSnippet], {
                          type: 'text/plain',
                        });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = 'saved_delivery.py';
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="inline-flex items-center gap-1 text-zinc-200 hover:text-emerald-400 font-medium"
                    >
                      <Download className="w-3 h-3" />
                      <span>saved_delivery.py</span>
                    </button>
                    <a
                      href={`https://t.me/share/url?url=${encodeURIComponent(
                        typeof window !== 'undefined' ? window.location.origin : 'https://blackxera-startup.vercel.app'
                      )}&text=${encodeURIComponent(
                        verifiedOrders[0].deliveredKitText ||
                          buildCompleteStartupTelegramText({
                            brandName: ownerConfig.brandName,
                            ownerHandle: ownerConfig.ownerHandle,
                            orderId: verifiedOrders[0].orderId,
                            buyerName: verifiedOrders[0].buyerName,
                            buyerGmail: verifiedOrders[0].buyerGmail,
                            buyerTelegram: verifiedOrders[0].buyerTelegram,
                            utr: verifiedOrders[0].utr,
                            amountInr: verifiedOrders[0].amountInr,
                            siteUrl:
                              typeof window !== 'undefined'
                                ? window.location.origin
                                : 'https://blackxera-startup.vercel.app',
                          })
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-400 hover:underline font-medium"
                    >
                      <Send className="w-3 h-3" />
                      <span>Save Panel Links to TG Saved Messages</span>
                    </a>
                  </div>
                </div>
              )}

              {!unlocked && pendingOrders[0] && (
                <div className="bg-black border border-amber-500/35 rounded-xl p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-amber-400 font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Pending Verification: {pendingOrders[0].orderId}</span>
                    </span>
                    <span className="font-mono">UTR {pendingOrders[0].utr}</span>
                  </div>
                  <p className="text-zinc-400 leading-relaxed">
                    Payment receive confirm hote hi Bot aapko sabhi panel links aur files turant bhej dega:
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={checkingPendingId === pendingOrders[0].orderId}
                      onClick={() => refreshOrderStatus(pendingOrders[0].orderId)}
                      className="inline-flex items-center gap-1.5 text-emerald-400 hover:underline font-medium"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          checkingPendingId === pendingOrders[0].orderId ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Check Payment Approval Now</span>
                    </button>
                    {(pendingOrders[0].claimDeepLink || ownerConfig.botUsername) && (
                      <a
                        href={
                          pendingOrders[0].claimDeepLink ||
                          `https://t.me/${ownerConfig.botUsername.replace(/^@/, '')}?start=${encodeURIComponent(
                            pendingOrders[0].orderId
                          )}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-zinc-200 hover:text-emerald-400 font-medium"
                      >
                        <Send className="w-3 h-3" />
                        <span>Connect Bot (/start)</span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* SECTION 3B: BLACKX ERA 6 BOT CODE FILES (.PY) */}
        <section id="bot-codes" className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-800/80 pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                <Code2 className="w-3.5 h-3.5" />
                <span>Ready-To-Run Python Bot Files · BlackX Era Series</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-100 mt-1">
                BlackX Era — 6 Ready Bot Code Files
              </h2>
              <p className="text-sm text-zinc-400 mt-1 max-w-3xl">
                Alag-alag selling business ke liye 6 ready `.py` bot files (TG Account Selling, WhatsApp OTP, Voting Contest, SMM Reseller, VIP Channel Access, Saved Messages Deliverer). Buyer Bot ke <span className="font-mono text-emerald-400">/start</span> menu se seedha Bot me hi buy, QR pay &amp; download kar sakte hain — approve hote hi sabhi `.py` files aur Termux/PC use guide turant Bot DM aur yahan unlock ho jaate hain.
              </p>
            </div>

            {(unlocked || isOwnerAdmin) && (
              <button
                type="button"
                onClick={() => {
                  const bundleTxt = buildAllBotCodesBundleText(
                    ownerConfig.brandName,
                    ownerConfig.ownerHandle
                  );
                  const blob = new Blob([bundleTxt], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'BlackX_Era_All_6_Bots_Bundle.txt';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2.5 px-4 rounded-xl whitespace-nowrap shrink-0 self-start"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download All 6 BlackX Era Bots (.txt Bundle)</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {STARTUP_BOT_SCRIPTS_CATALOG.map((b) => {
              const canAccess = unlocked || isOwnerAdmin;
              const expanded = openBotScriptId === b.id;
              return (
                <div
                  key={b.id}
                  className="bg-[#090A0D] border border-zinc-800/90 rounded-2xl p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[11px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-lg truncate">
                        {b.filename}
                      </span>
                      {!canAccess && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 shrink-0">
                          <Lock className="w-3 h-3" />
                          <span>Locked</span>
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="font-display text-base font-bold text-zinc-100">
                        {b.title}
                      </h3>
                      <div className="text-[11px] text-emerald-400/90 mt-0.5 font-medium">
                        {b.shortTag}
                      </div>
                    </div>

                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {b.description}
                    </p>

                    <div className="bg-black border border-zinc-800/80 rounded-xl px-3 py-2 font-mono text-[11px] text-zinc-300">
                      {b.requirements}
                    </div>

                    <ul className="space-y-1.5 text-xs text-zinc-300">
                      {b.highlights.map((hl) => (
                        <li key={hl} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-zinc-800/80">
                    {!canAccess ? (
                      <button
                        type="button"
                        onClick={openCheckoutWithGmailCheck}
                        className="w-full inline-flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-emerald-400 font-semibold text-xs py-2.5 px-4 rounded-xl transition-colors"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Unlock All 6 Files · ₹{price}</span>
                      </button>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenBotScriptId(expanded ? null : b.id)
                            }
                            className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs font-medium px-3 py-1.5 rounded-lg"
                          >
                            <Eye className="w-3.5 h-3.5 text-emerald-400" />
                            <span>{expanded ? 'Hide Code' : 'Preview Code'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => copySnippet(`bot-${b.id}`, b.code)}
                            className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs px-3 py-1.5 rounded-lg"
                          >
                            {copiedId === `bot-${b.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedId === `bot-${b.id}` ? 'Copied' : 'Copy'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const blob = new Blob([b.code], { type: 'text/x-python' });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = b.filename;
                              a.click();
                              URL.revokeObjectURL(url);
                            }}
                            className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs px-3 py-1.5 rounded-lg"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download .py</span>
                          </button>
                        </div>

                        {expanded && (
                          <pre className="bg-black border border-zinc-800 rounded-xl p-3 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-64 leading-relaxed">
                            {b.code}
                          </pre>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 4: CLEAR BEGINNER FAQ (REAL ANSWERS) */}
        <section aria-label="Common Beginner Questions" className="space-y-5">
          <div className="flex items-center gap-2.5 border-b border-zinc-800/80 pb-4">
            <HelpCircle className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <h2 className="font-display text-xl font-bold text-zinc-100">
                Khareedne Se Pehle Sab Sawaalon Ke Saaf Jawaab
              </h2>
              <p className="text-xs text-zinc-400">
                Real clarity taaki koi doubt ya confusion na rahe
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                q: 'Kya is startup ke liye laptop ya coding aana zaroori hai?',
                a: 'Bilkul nahi. Mobile phone (Termux/browser) se hi pura TG panel, SMM API aur Saved Messages bot chalaya ja sakta hai. Har step hindi/hinglish me clear likha hai.',
              },
              {
                q: `₹${price} dene ke baad kya koi monthly fee ya hidden charge hai?`,
                a: `Nahi. ₹${price} ek baar ki complete startup fee hai. Aage jab aap apne clients ke liye SMM panel se followers/members ya OTP kharidenge tab sirf uska wholesale rate lagega.`,
              },
              {
                q: 'Payment karne ke baad mujhe panels aur saaman kaise aur kab milega?',
                a: `UPI (${ownerConfig.upiId}) par ₹${price} pay karke apna 12-digit UTR submit karne ke baad jab owner account me payment receive confirm hota hai, tabhi order approve hota hai aur saare real saste panel links + basic setup guide seedha aapke Telegram aur Saved Messages me mil jaati hai.`,
              },
              {
                q: 'Agar setup karte waqt kahin atak gaye to help kaun karega?',
                a: `Aapko direct official owner ${ownerConfig.ownerHandle} ka Telegram support milta hai jahan se bot token, vault channel ya panel setup me turant help mil jaati hai.`,
              },
            ].map((faq) => (
              <div
                key={faq.q}
                className="bg-[#090A0D] border border-zinc-800/90 rounded-2xl p-5 space-y-2"
              >
                <h3 className="font-display text-sm sm:text-base font-bold text-zinc-100">
                  {faq.q}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Clean Quiet Footer */}
      <footer className="border-t border-zinc-800/80 py-6 px-4 sm:px-6 bg-black">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <span>
            © {new Date().getFullYear()} {ownerConfig.brandName} · Owner {ownerConfig.ownerHandle}
          </span>
          <div className="flex items-center gap-5">
            <a
              href={ownerConfig.supportTelegram}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-emerald-400 transition-colors font-medium text-zinc-300"
            >
              <span>DM {ownerConfig.ownerHandle}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={ownerConfig.channelTelegram}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-emerald-400 transition-colors"
            >
              <span>Updates</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => {
                setPendingCheckoutAfterLogin(false);
                setAuthModalOpen(true);
              }}
              className="inline-flex items-center gap-1 hover:text-emerald-400 transition-colors"
            >
              <RealAppIcon brand="gmail" className="w-3.5 h-3.5" />
              <span>{currentUser ? currentUser.gmail : 'Gmail Login'}</span>
            </button>
            {isOwnerAdmin && (
              <button
                type="button"
                onClick={() => setOwnerOpen(true)}
                className="inline-flex items-center gap-1 hover:text-emerald-400 transition-colors font-medium text-emerald-400"
              >
                <Lock className="w-3 h-3 text-emerald-400" />
                <span>Admin Panel (Sales &amp; Delivery)</span>
              </button>
            )}
          </div>
        </div>
      </footer>

      <GmailAuthModal
        isOpen={authModalOpen}
        currentUser={currentUser}
        botUsername={ownerConfig.botUsername}
        pendingCheckoutAfterLogin={pendingCheckoutAfterLogin}
        onAuthSuccess={handleGmailAuthSuccess}
        onOpenAdmin={() => {
          setPendingCheckoutAfterLogin(false);
          setAuthModalOpen(false);
          setOwnerOpen(true);
        }}
        onLogout={() => {
          setCurrentUser(null);
          setOwnerOpen(false);
          setAuthModalOpen(false);
        }}
        onProceedToCheckout={() => {
          setPendingCheckoutAfterLogin(false);
          setAuthModalOpen(false);
          setCheckoutOpen(true);
        }}
        onClose={() => {
          setPendingCheckoutAfterLogin(false);
          setAuthModalOpen(false);
        }}
      />

      <StartupCheckoutModal
        isOpen={checkoutOpen}
        ownerConfig={ownerConfig}
        currentUser={currentUser}
        selectedAppName={activeApp.name}
        selectedMessageIds={activeApp.vaultMessageIds}
        onRequestGmailLogin={() => {
          setCheckoutOpen(false);
          setPendingCheckoutAfterLogin(true);
          setAuthModalOpen(true);
        }}
        onClose={() => setCheckoutOpen(false)}
        onOrderCompleted={(receipt) => setOrders((prev) => [receipt, ...prev])}
        onOrderUpdated={(updated) =>
          setOrders((prev) =>
            prev.map((o) => (o.orderId === updated.orderId ? updated : o))
          )
        }
      />

      {isOwnerAdmin && (
        <OwnerDeliveryPanel
          isOpen={ownerOpen}
          ownerConfig={ownerConfig}
          currentUserGmail={currentUser?.gmail}
          localOrders={orders}
          onSave={(updated) => setOwnerConfig(updated)}
          onClose={() => setOwnerOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
