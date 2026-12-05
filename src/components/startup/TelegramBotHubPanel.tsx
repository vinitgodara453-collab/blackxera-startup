import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Lock,
  Menu,
  MoreVertical,
  Send,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import {
  BUNDLE_CATALOG_ITEM,
  FULL_MARKETPLACE_CATALOG,
  MarketplaceCatalogItem,
  isItemUnlockedForOrders,
  resolveItemPrice,
} from '../../data/startupMarketplaceCatalog';
import { StartupOwnerConfig } from '../../data/startupAppsCatalog';
import { StartupUserSession } from './GmailAuthModal';
import { StartupOrderReceipt } from './StartupCheckoutModal';

interface TelegramBotHubPanelProps {
  ownerConfig: StartupOwnerConfig;
  currentUser: StartupUserSession | null;
  verifiedOrders: StartupOrderReceipt[];
  pendingOrders: StartupOrderReceipt[];
  isOwnerAdmin: boolean;
  onBuyItem: (item: MarketplaceCatalogItem) => void;
  onOpenAuth: () => void;
  onOpenAdmin: () => void;
  onSwitchToStore: (category?: 'all' | 'bot' | 'panel' | 'website') => void;
}

type BotViewKey =
  | 'welcome'
  | 'bots'
  | 'websites'
  | 'panels'
  | 'smm_otp'
  | 'downloads'
  | 'orders'
  | 'howto'
  | 'profile'
  | 'rules';

export const TelegramBotHubPanel: React.FC<TelegramBotHubPanelProps> = ({
  ownerConfig,
  currentUser,
  verifiedOrders,
  pendingOrders,
  isOwnerAdmin,
  onBuyItem,
  onOpenAuth,
  onOpenAdmin,
  onSwitchToStore,
}) => {
  const [activeView, setActiveView] = useState<BotViewKey>('welcome');
  const [lastCmd, setLastCmd] = useState('/start');
  const [menuOpen, setMenuOpen] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const botUsernameClean = (ownerConfig.botUsername || 'BlackXeraDeliveryBot')
    .replace(/^@/, '')
    .trim();
  const botUrl = `https://t.me/${botUsernameClean}`;
  const bundlePrice = resolveItemPrice(
    BUNDLE_CATALOG_ITEM,
    ownerConfig.itemPrices,
    ownerConfig.startupPriceInr
  );

  const botItems = useMemo(
    () => FULL_MARKETPLACE_CATALOG.filter((i) => i.category === 'bot'),
    []
  );
  const panelItems = useMemo(
    () => FULL_MARKETPLACE_CATALOG.filter((i) => i.category === 'panel'),
    []
  );
  const websiteItems = useMemo(
    () => FULL_MARKETPLACE_CATALOG.filter((i) => i.category === 'website'),
    []
  );

  const unlockedItems = useMemo(
    () =>
      FULL_MARKETPLACE_CATALOG.filter(
        (item) =>
          item.category !== 'bundle' &&
          isItemUnlockedForOrders(item.id, verifiedOrders, isOwnerAdmin)
      ),
    [verifiedOrders, isOwnerAdmin]
  );

  const handleSelectCommand = (view: BotViewKey, cmdLabel: string) => {
    setActiveView(view);
    setLastCmd(cmdLabel);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(id);
    window.setTimeout(() => setCopiedKey((cur) => (cur === id ? null : cur)), 1500);
  };

  const triggerDownload = (filename: string, content: string) => {
    const type = filename.endsWith('.html')
      ? 'text/html'
      : filename.endsWith('.py')
      ? 'text/x-python'
      : 'text/plain';
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const userDisplayName = currentUser?.name || 'Guest Buyer';
  const userDisplayId = currentUser?.id
    ? currentUser.id.replace(/\D/g, '').slice(-9) || currentUser.id
    : 'Link Gmail / TG ID';
  const userDisplayTg = currentUser?.telegramId
    ? currentUser.telegramId.startsWith('@') || /^-?\d+$/.test(currentUser.telegramId)
      ? currentUser.telegramId
      : `@${currentUser.telegramId}`
    : '@yourhandle';

  return (
    <section
      aria-label="BlackXera Delivery Hub Live Telegram Bot"
      className="max-w-3xl mx-auto bg-[#0e1621] border border-[#1f2c3d] rounded-2xl overflow-hidden shadow-2xl"
    >
      {/* Top Telegram Window Header — Strictly BlackXera Branding */}
      <div className="bg-[#17212b] border-b border-[#0c131d] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => handleSelectCommand('welcome', '/start')}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-[#222e3d] transition-colors shrink-0"
            aria-label="Reset bot view to /start"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="w-9 h-9 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center font-display font-bold text-xs text-emerald-400 shrink-0">
            BX
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-bold text-zinc-100 truncate">
              BlackXera Delivery Hub
            </div>
            <div className="text-[11px] font-mono text-[#7a8f9e] truncate">
              @{botUsernameClean} · bot
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={
              currentUser
                ? `${botUrl}?start=${encodeURIComponent(`login_${currentUser.id}`)}`
                : botUrl
            }
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 bg-[#233243] hover:bg-[#2b3d52] text-emerald-400 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Open in Telegram</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <button
            type="button"
            onClick={() => onSwitchToStore('all')}
            aria-label="Switch to full storefront view"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-[#222e3d]"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chat Body */}
      <div className="p-4 sm:p-5 space-y-3 bg-[#0e1621]">
        {/* Date Pill */}
        <div className="flex justify-center">
          <span className="bg-[#182533] text-[#8ba1b3] text-[11px] font-medium px-3 py-1 rounded-full">
            Today · Live Bot
          </span>
        </div>

        {/* Outgoing Command Bubble */}
        <div className="flex justify-end">
          <div className="bg-[#2b5278] text-zinc-100 text-xs sm:text-sm font-mono px-3.5 py-2 rounded-2xl rounded-br-sm inline-flex items-center gap-2">
            <span>{lastCmd}</span>
            <span className="text-[10px] text-[#9ec3e6] tabular-nums">Live ✓✓</span>
          </div>
        </div>

        {/* Main Bot Message Card */}
        <div className="bg-[#182533] border border-[#223244] rounded-2xl rounded-tl-sm p-4 space-y-3 max-w-2xl">
          <div className="flex items-center justify-between gap-2">
            <div className="font-display text-sm sm:text-base font-bold text-zinc-100">
              BlackXera Delivery Hub
            </div>
            <span className="font-mono text-[11px] text-emerald-400 tabular-nums">
              Pack ₹{bundlePrice}
            </span>
          </div>

          {/* Account Summary Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs bg-[#111c28] border border-[#203042] rounded-xl p-3">
            <div className="flex items-center gap-1.5 text-zinc-300 truncate">
              <span className="text-[#7c94a8]">Name:</span>
              <span className="font-semibold text-zinc-100 truncate">{userDisplayName}</span>
            </div>
            <div className="flex items-center gap-1.5 text-zinc-300 truncate">
              <span className="text-[#7c94a8]">Account ID:</span>
              <span className="font-mono text-sky-300 truncate">{userDisplayId}</span>
            </div>
            <div className="flex items-center gap-1.5 text-zinc-300 truncate">
              <span className="text-[#7c94a8]">Telegram:</span>
              <span className="font-mono text-emerald-300 truncate">{userDisplayTg}</span>
            </div>
            <div className="flex items-center gap-1.5 text-zinc-300 truncate">
              <span className="text-[#7c94a8]">Unlocked:</span>
              <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                {isOwnerAdmin
                  ? 'Owner Unlimited (16)'
                  : `${unlockedItems.length} / 15 Items Ready`}
              </span>
            </div>
          </div>

          {/* Interactive View Content Inside Bot Message */}
          {activeView === 'welcome' && (
            <div className="text-xs text-[#c6d4e0] leading-relaxed space-y-1.5">
              <p>
                Har item alag-alag ya ek saath Full Bundle (₹{bundlePrice}) kharidein. UPI QR pay aur approve hote hi Bot turant aapke TG DM me files &amp; links bhej deta hai.
              </p>
              <div className="text-[11px] text-[#8ba1b3] pt-0.5">
                Auto-Delivery &amp; Owner Approval Connected ({ownerConfig.ownerHandle})
              </div>
            </div>
          )}

          {activeView === 'bots' && (
            <div className="space-y-2 pt-1">
              <div className="text-xs font-semibold text-emerald-400">
                BlackX Era — 6 Ready Python Bots (.py Files)
              </div>
              <div className="space-y-1.5">
                {botItems.map((item) => {
                  const itemPrice = resolveItemPrice(item, ownerConfig.itemPrices);
                  const unlocked = isItemUnlockedForOrders(
                    item.id,
                    verifiedOrders,
                    isOwnerAdmin
                  );
                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 bg-[#111c28] border border-[#203042] rounded-xl px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-zinc-100 truncate">{item.title}</div>
                        <div className="font-mono text-[11px] text-[#7c94a8] truncate">
                          {item.deliverableFilename}
                        </div>
                      </div>
                      {unlocked && item.unlockedCode && item.deliverableFilename ? (
                        <button
                          type="button"
                          onClick={() =>
                            triggerDownload(item.deliverableFilename!, item.unlockedCode!)
                          }
                          className="inline-flex items-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0"
                        >
                          <Download className="w-3 h-3" />
                          <span>Download .py</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onBuyItem(item)}
                          className="inline-flex items-center gap-1 bg-[#223244] hover:bg-[#2b4057] text-emerald-400 font-semibold px-2.5 py-1 rounded-lg tabular-nums whitespace-nowrap shrink-0"
                        >
                          <span>Buy ₹{itemPrice}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeView === 'websites' && (
            <div className="space-y-2 pt-1">
              <div className="text-xs font-semibold text-emerald-400">
                BlackX Era — Ready Websites (HTML &amp; Full Storefront)
              </div>
              <div className="space-y-1.5">
                {websiteItems.map((item) => {
                  const itemPrice = resolveItemPrice(item, ownerConfig.itemPrices);
                  const unlocked = isItemUnlockedForOrders(
                    item.id,
                    verifiedOrders,
                    isOwnerAdmin
                  );
                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 bg-[#111c28] border border-[#203042] rounded-xl px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-zinc-100 truncate">{item.title}</div>
                        <div className="font-mono text-[11px] text-[#7c94a8] truncate">
                          {item.shortTag}
                        </div>
                      </div>
                      {unlocked && item.unlockedCode && item.deliverableFilename ? (
                        <button
                          type="button"
                          onClick={() =>
                            triggerDownload(item.deliverableFilename!, item.unlockedCode!)
                          }
                          className="inline-flex items-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0"
                        >
                          <Download className="w-3 h-3" />
                          <span>Download</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onBuyItem(item)}
                          className="inline-flex items-center gap-1 bg-[#223244] hover:bg-[#2b4057] text-emerald-400 font-semibold px-2.5 py-1 rounded-lg tabular-nums whitespace-nowrap shrink-0"
                        >
                          <span>Buy ₹{itemPrice}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {(activeView === 'panels' || activeView === 'smm_otp') && (
            <div className="space-y-2 pt-1">
              <div className="text-xs font-semibold text-emerald-400">
                Verified Low-Deposit Panels (Lolzteam / LZT, HStock, DarkStore, SMM &amp; OTP)
              </div>
              <div className="space-y-1.5">
                {panelItems.map((item) => {
                  const itemPrice = resolveItemPrice(item, ownerConfig.itemPrices);
                  const unlocked = isItemUnlockedForOrders(
                    item.id,
                    verifiedOrders,
                    isOwnerAdmin
                  );
                  return (
                    <div
                      key={item.id}
                      className="bg-[#111c28] border border-[#203042] rounded-xl px-3 py-2 text-xs space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-medium text-zinc-100">{item.title}</div>
                          <div className="text-[11px] text-[#7c94a8]">{item.shortTag}</div>
                        </div>
                        {unlocked ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-medium shrink-0">
                            <Unlock className="w-3 h-3" />
                            <span>Unlocked</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onBuyItem(item)}
                            className="inline-flex items-center gap-1 bg-[#223244] hover:bg-[#2b4057] text-emerald-400 font-semibold px-2.5 py-1 rounded-lg tabular-nums whitespace-nowrap shrink-0"
                          >
                            <Lock className="w-3 h-3" />
                            <span>Buy ₹{itemPrice}</span>
                          </button>
                        )}
                      </div>
                      {unlocked && (
                        <div className="bg-[#0b131c] border border-emerald-500/25 rounded-lg p-2 font-mono text-[11px] text-emerald-300 flex items-start justify-between gap-2">
                          <span className="whitespace-pre-wrap break-all">{item.unlockedDetails}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(item.id, item.unlockedDetails)}
                            className="p-1 text-zinc-400 hover:text-emerald-400 shrink-0"
                            aria-label="Copy panel details"
                          >
                            {copiedKey === item.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeView === 'downloads' && (
            <div className="space-y-2 pt-1">
              <div className="text-xs font-semibold text-emerald-400">
                Your Unlocked Downloads ({unlockedItems.length})
              </div>
              {unlockedItems.length === 0 ? (
                <div className="bg-[#111c28] border border-[#203042] rounded-xl p-3 text-xs text-zinc-300 space-y-2">
                  <p>Abhi koi paid item unlock nahi hai. Koi ek item buy karein ya Full Bundle (₹{bundlePrice}) unlock karein:</p>
                  <button
                    type="button"
                    onClick={() => onBuyItem(BUNDLE_CATALOG_ITEM)}
                    className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold px-3 py-1.5 rounded-lg"
                  >
                    Buy All-In-One Pack · ₹{bundlePrice}
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {unlockedItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 bg-[#111c28] border border-[#203042] rounded-xl px-3 py-2 text-xs"
                    >
                      <span className="text-zinc-100 truncate">{item.title}</span>
                      {item.unlockedCode && item.deliverableFilename ? (
                        <button
                          type="button"
                          onClick={() =>
                            triggerDownload(item.deliverableFilename!, item.unlockedCode!)
                          }
                          className="inline-flex items-center gap-1 text-emerald-400 hover:underline font-medium shrink-0"
                        >
                          <Download className="w-3 h-3" />
                          <span>Save</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleCopy(`dl-${item.id}`, item.unlockedDetails)}
                          className="inline-flex items-center gap-1 text-emerald-400 hover:underline font-medium shrink-0"
                        >
                          <Copy className="w-3 h-3" />
                          <span>{copiedKey === `dl-${item.id}` ? 'Copied' : 'Copy Link'}</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeView === 'orders' && (
            <div className="space-y-2 pt-1 text-xs">
              <div className="font-semibold text-emerald-400">
                My Orders (Verified: {verifiedOrders.length} · Pending: {pendingOrders.length})
              </div>
              {verifiedOrders.length === 0 && pendingOrders.length === 0 ? (
                <div className="bg-[#111c28] border border-[#203042] rounded-xl p-3 text-zinc-400">
                  Koi order nahi mila. Gmail Sign In karein ya naya order place karein.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {[...pendingOrders, ...verifiedOrders].slice(0, 5).map((o) => (
                    <div
                      key={o.orderId}
                      className="flex flex-wrap items-center justify-between gap-2 bg-[#111c28] border border-[#203042] rounded-xl px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-zinc-100">
                          {o.orderId} · ₹{o.amountInr}
                        </div>
                        <div className="text-[11px] text-[#7c94a8] truncate">{o.appFocus}</div>
                      </div>
                      <span
                        className={`font-semibold capitalize ${
                          o.status === 'verified'
                            ? 'text-emerald-400'
                            : o.status === 'pending'
                            ? 'text-amber-400'
                            : 'text-red-400'
                        }`}
                      >
                        {o.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeView === 'howto' && (
            <pre className="bg-[#111c28] border border-[#203042] rounded-xl p-3 text-[11px] font-mono text-emerald-300 overflow-x-auto leading-relaxed">
{`1. @BotFather -> /newbot -> copy BOT_TOKEN
2. Send /myid to @${botUsernameClean} -> copy OWNER_ID
3. Edit .py file -> paste BOT_TOKEN, OWNER_ID & UPI
4. Run on Phone (Termux) or PC:
   pkg install python -y
   pip install pyTelegramBotAPI requests telethon
   python blackxera_tg_account_selling_bot.py`}
            </pre>
          )}

          {activeView === 'profile' && (
            <div className="bg-[#111c28] border border-[#203042] rounded-xl p-3 text-xs space-y-2">
              <div>
                Gmail: <span className="font-mono text-emerald-400">{currentUser?.gmail || 'Not signed in'}</span>
              </div>
              <div>
                UPI Receiving ID: <span className="font-mono text-zinc-200">{ownerConfig.upiId}</span>
              </div>
              <button
                type="button"
                onClick={onOpenAuth}
                className="bg-[#223244] hover:bg-[#2b4057] text-zinc-100 font-medium px-3 py-1.5 rounded-lg"
              >
                {currentUser ? 'Switch / Manage Account' : 'Sign In with Gmail'}
              </button>
            </div>
          )}

          {activeView === 'rules' && (
            <div className="bg-[#111c28] border border-[#203042] rounded-xl p-3 text-xs text-zinc-300 space-y-1 leading-relaxed">
              <div>1. Exact amount UPI par pay karke hi 12-digit UTR submit karein.</div>
              <div>2. Private panel links &amp; source codes verified purchase ke baad hi unlock hote hain.</div>
              <div>3. Fake/duplicate UTR auto-reject hota hai. Support: {ownerConfig.ownerHandle}</div>
            </div>
          )}
        </div>

        {/* Screenshot-Style Telegram Inline Keyboard Grid */}
        <div className="space-y-1.5 max-w-2xl">
          {/* Row 1: 2 cols */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectCommand('bots', '/bots')}
              className="bg-[#233243] hover:bg-[#2a3c50] text-zinc-100 text-xs font-medium py-2.5 px-3 rounded-lg transition-colors whitespace-nowrap"
            >
              Buy Bot Codes (6)
            </button>
            <button
              type="button"
              onClick={() => handleSelectCommand('websites', '/websites')}
              className="bg-[#233243] hover:bg-[#2a3c50] text-zinc-100 text-xs font-medium py-2.5 px-3 rounded-lg transition-colors whitespace-nowrap"
            >
              Buy Websites (3)
            </button>
          </div>

          {/* Row 2: Full-width Emerald CTA */}
          <button
            type="button"
            onClick={() => handleSelectCommand('panels', '/panels')}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold py-2.5 px-3 rounded-lg transition-colors"
          >
            Buy &amp; Unlock Cheap Panels (Lolzteam / LZT / HStock / DarkStore)
          </button>

          {/* Row 3: Full-width Dark Bar */}
          <button
            type="button"
            onClick={() => handleSelectCommand('smm_otp', '/smm')}
            className="w-full bg-[#233243] hover:bg-[#2a3c50] text-zinc-100 text-xs font-medium py-2.5 px-3 rounded-lg transition-colors"
          >
            Wholesale SMM-Panel &amp; OTP Direct API
          </button>

          {/* Row 4: Full-width Emerald Bar */}
          <button
            type="button"
            onClick={() => handleSelectCommand('downloads', '/downloads')}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold py-2.5 px-3 rounded-lg transition-colors"
          >
            Download Unlocked .py Bots &amp; Websites
          </button>

          {/* Row 5: 2 cols */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onSwitchToStore('bot')}
              className="bg-[#233243] hover:bg-[#2a3c50] text-zinc-100 text-xs font-medium py-2.5 px-3 rounded-lg transition-colors whitespace-nowrap"
            >
              Source Codes
            </button>
            <button
              type="button"
              onClick={() => onSwitchToStore('panel')}
              className="bg-[#233243] hover:bg-[#2a3c50] text-zinc-100 text-xs font-medium py-2.5 px-3 rounded-lg transition-colors whitespace-nowrap"
            >
              All Panels Store
            </button>
          </div>

          {/* Row 6: 2 cols */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectCommand('orders', '/orders')}
              className="bg-[#233243] hover:bg-[#2a3c50] text-zinc-100 text-xs font-medium py-2.5 px-3 rounded-lg transition-colors whitespace-nowrap"
            >
              My Orders
            </button>
            <button
              type="button"
              onClick={() => handleSelectCommand('howto', '/howto')}
              className="bg-[#233243] hover:bg-[#2a3c50] text-zinc-100 text-xs font-medium py-2.5 px-3 rounded-lg transition-colors whitespace-nowrap"
            >
              Termux / PC Guide
            </button>
          </div>

          {/* Row 7: 2 cols */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onBuyItem(BUNDLE_CATALOG_ITEM)}
              className="bg-[#233243] hover:bg-[#2a3c50] text-emerald-400 text-xs font-semibold py-2.5 px-3 rounded-lg transition-colors whitespace-nowrap tabular-nums"
            >
              Buy Full Pack · ₹{bundlePrice}
            </button>
            <button
              type="button"
              onClick={() => handleSelectCommand('profile', '/profile')}
              className="bg-[#233243] hover:bg-[#2a3c50] text-zinc-100 text-xs font-medium py-2.5 px-3 rounded-lg transition-colors whitespace-nowrap"
            >
              Profile &amp; Gmail
            </button>
          </div>

          {/* Row 8: Support + Owner-Only Crimson Admin Button */}
          <div className="grid grid-cols-2 gap-1.5">
            <a
              href={ownerConfig.supportTelegram}
              target="_blank"
              rel="noreferrer"
              className="bg-[#233243] hover:bg-[#2a3c50] text-zinc-100 text-xs font-medium py-2.5 px-3 rounded-lg transition-colors text-center whitespace-nowrap"
            >
              Support ({ownerConfig.ownerHandle})
            </a>
            {isOwnerAdmin ? (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="bg-red-700 hover:bg-red-600 text-white text-xs font-semibold py-2.5 px-3 rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin Controls</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSwitchToStore('website')}
                className="bg-[#233243] hover:bg-[#2a3c50] text-zinc-100 text-xs font-medium py-2.5 px-3 rounded-lg transition-colors whitespace-nowrap"
              >
                All Websites Store
              </button>
            )}
          </div>

          {/* Row 9: Full-width Rules */}
          <button
            type="button"
            onClick={() => handleSelectCommand('rules', '/rules')}
            className="w-full bg-[#233243] hover:bg-[#2a3c50] text-zinc-100 text-xs font-medium py-2.5 px-3 rounded-lg transition-colors"
          >
            Guidelines &amp; Rules
          </button>
        </div>
      </div>

      {/* Bottom Telegram Menu & Quick Commands Bar */}
      <div className="bg-[#17212b] border-t border-[#0c131d] px-3.5 py-2.5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 bg-[#2979ff] hover:bg-[#2167db] text-white text-xs font-semibold px-3 py-1.5 rounded-full transition-colors shrink-0"
        >
          <Menu className="w-3.5 h-3.5" />
          <span>Menu</span>
        </button>

        {menuOpen ? (
          <div className="flex flex-wrap items-center gap-1.5 flex-1 text-[11px] font-mono">
            {[
              { cmd: '/start', view: 'welcome' as BotViewKey },
              { cmd: '/bots', view: 'bots' as BotViewKey },
              { cmd: '/panels', view: 'panels' as BotViewKey },
              { cmd: '/websites', view: 'websites' as BotViewKey },
              { cmd: '/howto', view: 'howto' as BotViewKey },
            ].map((item) => (
              <button
                key={item.cmd}
                type="button"
                onClick={() => handleSelectCommand(item.view, item.cmd)}
                className={`px-2 py-1 rounded-md transition-colors ${
                  lastCmd === item.cmd
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'text-[#8ea5b8] hover:text-zinc-100 hover:bg-[#222e3d]'
                }`}
              >
                {item.cmd}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onBuyItem(BUNDLE_CATALOG_ITEM)}
              className="px-2 py-1 rounded-md text-emerald-400 hover:bg-[#222e3d]"
            >
              /buy
            </button>
            {isOwnerAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="px-2 py-1 rounded-md text-red-400 hover:bg-red-500/15"
              >
                /admin
              </button>
            )}
          </div>
        ) : (
          <span className="text-xs text-[#7c94a8] flex-1">
            Commands: /start, /bots, /panels, /websites, /buy
          </span>
        )}
      </div>
    </section>
  );
};
