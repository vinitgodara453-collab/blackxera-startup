import React, { useMemo, useState } from 'react';
import {
  Lock,
  Send,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Copy,
  Check,
  Download,
  X,
  Search,
  Users,
  ShoppingBag,
  Settings,
  Megaphone,
  Globe,
  Tag,
  Plus,
} from 'lucide-react';
import {
  isOwnerAdminGmail,
} from '../../data/startupPanelsCatalog';
import {
  FULL_MARKETPLACE_CATALOG,
  resolveItemPrice,
} from '../../data/startupMarketplaceCatalog';
import { StartupOwnerConfig } from '../../data/startupAppsCatalog';
import { ServerPurchaseOrder, StartupUserSession } from './GmailAuthModal';
import { StartupOrderReceipt } from './StartupCheckoutModal';

interface OwnerDeliveryPanelProps {
  isOpen: boolean;
  ownerConfig: StartupOwnerConfig;
  currentUserGmail?: string | null;
  localOrders?: StartupOrderReceipt[];
  onSave: (updated: StartupOwnerConfig) => void;
  onOrderAdded?: (receipt: StartupOrderReceipt) => void;
  onClose: () => void;
}

type AdminTab = 'ledger' | 'prices' | 'users' | 'delivery' | 'channels';

export const OwnerDeliveryPanel: React.FC<OwnerDeliveryPanelProps> = ({
  isOpen,
  ownerConfig,
  currentUserGmail,
  localOrders = [],
  onSave,
  onOrderAdded,
  onClose,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('ledger');
  const [serverOrders, setServerOrders] = useState<ServerPurchaseOrder[]>([]);
  const [serverUsers, setServerUsers] = useState<StartupUserSession[]>([]);
  const [loadingLedger, setLoadingLedger] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'verified' | 'pending' | 'revoked'>('all');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const [form, setForm] = useState<StartupOwnerConfig>(ownerConfig);
  const [imapEmail, setImapEmail] = useState('');
  const [imapAppPassword, setImapAppPassword] = useState('');
  const [hasImapPassword, setHasImapPassword] = useState(false);
  const [webhookSecret, setWebhookSecret] = useState('bx-pay-2026');
  const [customDeliveryPayload, setCustomDeliveryPayload] = useState('');
  const [botWebhookUrl, setBotWebhookUrl] = useState('');
  const [ownerChatId, setOwnerChatId] = useState('');
  const [testingOwnerBot, setTestingOwnerBot] = useState(false);
  const [ownerBotTestMsg, setOwnerBotTestMsg] = useState('');
  const [vaultFilesCount, setVaultFilesCount] = useState(0);
  const [hasServerBotToken, setHasServerBotToken] = useState(false);
  const [savingPayCfg, setSavingPayCfg] = useState(false);
  const [payCfgMsg, setPayCfgMsg] = useState('');
  const [ownerSaveMsg, setOwnerSaveMsg] = useState('');
  const [checkingBot, setCheckingBot] = useState(false);
  const [botResult, setBotResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [testTarget, setTestTarget] = useState('');
  const [testResult, setTestResult] = useState<string | null>(null);
  const [copiedPy, setCopiedPy] = useState(false);

  const [channelsInput, setChannelsInput] = useState(ownerConfig.broadcastChannels || '');
  const [knownChannels, setKnownChannels] = useState<
    Array<{ chatId: string; title: string; username?: string; status: string }>
  >([]);
  const [websiteUrlInput, setWebsiteUrlInput] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : 'https://blackxera-startup.vercel.app'
  );
  const [promoMessageText, setPromoMessageText] = useState('');
  const [broadcasting, setBroadcasting] = useState(false);
  const [broadcastError, setBroadcastError] = useState('');
  const [broadcastSummary, setBroadcastSummary] = useState('');
  const [broadcastResults, setBroadcastResults] = useState<
    Array<{ channel: string; ok: boolean; error?: string }>
  >([]);
  const [copiedEnvSnippet, setCopiedEnvSnippet] = useState(false);

  const [itemPricesDraft, setItemPricesDraft] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const item of FULL_MARKETPLACE_CATALOG) {
      initial[item.id] = resolveItemPrice(item, ownerConfig.itemPrices, ownerConfig.startupPriceInr);
    }
    return initial;
  });
  const [savingPrices, setSavingPrices] = useState(false);
  const [pricesMsg, setPricesMsg] = useState('');

  const [showAddOrder, setShowAddOrder] = useState(false);
  const [mBuyerName, setMBuyerName] = useState('');
  const [mBuyerGmail, setMBuyerGmail] = useState('');
  const [mBuyerTg, setMBuyerTg] = useState('');
  const [mItemId, setMItemId] = useState('bundle:all-in-one');
  const [mAmountInr, setMAmountInr] = useState<number>(() => ownerConfig.startupPriceInr || 200);
  const [mUtr, setMUtr] = useState('');
  const [mStatus, setMStatus] = useState<'verified' | 'pending'>('verified');
  const [addingOrder, setAddingOrder] = useState(false);
  const [addOrderFeedback, setAddOrderFeedback] = useState('');

  // Merge server ledger with local device orders as a fallback if serverless /tmp resets
  const combinedOrders = useMemo(() => {
    const map = new Map<string, ServerPurchaseOrder>();
    for (const o of serverOrders) {
      map.set(o.orderId, o);
    }
    for (const lo of localOrders) {
      if (!map.has(lo.orderId)) {
        map.set(lo.orderId, {
          orderId: lo.orderId,
          buyerName: lo.buyerName,
          buyerGmail: lo.buyerGmail || 'local@gmail.com',
          buyerTelegram: lo.buyerTelegram,
          appFocus: lo.appFocus || 'Complete 8-App Kit',
          utr: lo.utr,
          amountInr: lo.amountInr,
          status: lo.status || 'verified',
          deliveredDirect: lo.deliveredDirect,
          claimDeepLink: lo.claimDeepLink,
          createdAt: lo.createdAt,
          timestamp: lo.timestamp || Date.now(),
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }, [serverOrders, localOrders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return combinedOrders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        o.buyerGmail.toLowerCase().includes(q) ||
        o.buyerName.toLowerCase().includes(q) ||
        o.buyerTelegram.toLowerCase().includes(q) ||
        o.utr.toLowerCase().includes(q) ||
        o.appFocus.toLowerCase().includes(q)
      );
    });
  }, [combinedOrders, searchQuery, statusFilter]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return serverUsers.filter((u) => {
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.gmail.toLowerCase().includes(q) ||
        u.telegramId.toLowerCase().includes(q)
      );
    });
  }, [serverUsers, searchQuery]);

  const totalRevenue = useMemo(
    () =>
      combinedOrders
        .filter((o) => o.status !== 'revoked')
        .reduce((sum, o) => sum + (Number(o.amountInr) || 0), 0),
    [combinedOrders]
  );

  const verifiedCount = useMemo(
    () => combinedOrders.filter((o) => o.status === 'verified').length,
    [combinedOrders]
  );

  if (!isOpen || !isOwnerAdminGmail(currentUserGmail)) return null;

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://blackxera.store';

  const fetchAdminLedger = async (adminPin: string) => {
    setLoadingLedger(true);
    try {
      const res = await fetch('/api/startup/admin/ledger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: adminPin,
          adminGmail: currentUserGmail,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        users?: StartupUserSession[];
        orders?: ServerPurchaseOrder[];
        paymentConfig?: {
          imapEmail?: string;
          hasImapPassword?: boolean;
          webhookSecret?: string;
          telegramBotUsername?: string;
          hasBotToken?: boolean;
          telegramVaultChatId?: string;
          telegramDefaultMsgIds?: string;
          telegramBotWebhookUrl?: string;
          ownerChatId?: string;
          vaultFilesCount?: number;
          customDeliveryPayload?: string;
          broadcastChannels?: string;
          knownChannels?: Array<{ chatId: string; title: string; username?: string; status: string }>;
          upiId?: string;
          startupPriceInr?: number;
          itemPrices?: Record<string, number>;
        };
      };
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || 'Incorrect admin password' };
      }
      setServerUsers(Array.isArray(data.users) ? data.users : []);
      setServerOrders(Array.isArray(data.orders) ? data.orders : []);
      if (data.paymentConfig) {
        setImapEmail(data.paymentConfig.imapEmail || '');
        setHasImapPassword(Boolean(data.paymentConfig.hasImapPassword));
        if (data.paymentConfig.webhookSecret) {
          setWebhookSecret(data.paymentConfig.webhookSecret);
        }
        if (data.paymentConfig.telegramBotUsername || data.paymentConfig.upiId || data.paymentConfig.startupPriceInr || data.paymentConfig.itemPrices) {
          setForm((prev) => ({
            ...prev,
            botUsername: data.paymentConfig!.telegramBotUsername || prev.botUsername,
            upiId: data.paymentConfig!.upiId || prev.upiId,
            startupPriceInr: data.paymentConfig!.startupPriceInr || prev.startupPriceInr,
            itemPrices: data.paymentConfig!.itemPrices || prev.itemPrices,
          }));
          const mergedPrices: Record<string, number> = {};
          for (const item of FULL_MARKETPLACE_CATALOG) {
            mergedPrices[item.id] = resolveItemPrice(
              item,
              data.paymentConfig.itemPrices || ownerConfig.itemPrices,
              data.paymentConfig.startupPriceInr || ownerConfig.startupPriceInr
            );
          }
          setItemPricesDraft(mergedPrices);
        }
        setHasServerBotToken(Boolean(data.paymentConfig.hasBotToken));
        setBotWebhookUrl(data.paymentConfig.telegramBotWebhookUrl || '');
        setOwnerChatId(data.paymentConfig.ownerChatId || '');
        setVaultFilesCount(Number(data.paymentConfig.vaultFilesCount || 0));
        setCustomDeliveryPayload(data.paymentConfig.customDeliveryPayload || '');
        if (data.paymentConfig.broadcastChannels) {
          setChannelsInput(data.paymentConfig.broadcastChannels);
        }
        if (Array.isArray(data.paymentConfig.knownChannels)) {
          setKnownChannels(data.paymentConfig.knownChannels);
        }

        // Auto-rehydrate Bot connection silently if serverless cold start wiped /tmp store
        if (!data.paymentConfig.hasBotToken && form.botToken.trim().includes(':')) {
          fetch('/api/startup/admin/payment-config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              password: adminPin,
              adminGmail: currentUserGmail,
              telegramBotToken: form.botToken.trim(),
              telegramBotUsername: form.botUsername.trim(),
              telegramVaultChatId: form.vaultChatId.trim(),
              telegramDefaultMsgIds: form.defaultMessageIds.trim(),
              ownerChatId: (data.paymentConfig.ownerChatId || ownerChatId || '').trim(),
              broadcastChannels: (
                data.paymentConfig.broadcastChannels ||
                channelsInput ||
                ''
              ).trim(),
              customDeliveryPayload: data.paymentConfig.customDeliveryPayload || customDeliveryPayload,
              upiId: form.upiId.trim(),
              startupPriceInr: form.startupPriceInr,
            }),
          })
            .then((r) => r.json())
            .then((rehyd: { ok?: boolean; webhookUrl?: string; botUsername?: string }) => {
              if (rehyd.ok) {
                setHasServerBotToken(true);
                if (rehyd.webhookUrl) setBotWebhookUrl(rehyd.webhookUrl);
                if (rehyd.botUsername) {
                  setForm((prev) => ({ ...prev, botUsername: rehyd.botUsername! }));
                }
              }
            })
            .catch(() => undefined);
        }
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Failed to load admin ledger from server.' };
    } finally {
      setLoadingLedger(false);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pin.trim();
    setPinError('');
    setUnlocking(true);

    const serverCheck = await fetchAdminLedger(cleanPin);
    if (serverCheck.ok || cleanPin === ownerConfig.ownerPassword) {
      setUnlocked(true);
      setPinError('');
    } else {
      setPinError(serverCheck.error || 'Incorrect admin password (default: admin123).');
    }
    setUnlocking(false);
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    status: 'verified' | 'pending' | 'revoked'
  ) => {
    setUpdatingOrderId(orderId);
    try {
      const res = await fetch('/api/startup/admin/order-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: pin.trim() || ownerConfig.ownerPassword,
          adminGmail: currentUserGmail,
          orderId,
          status,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; orders?: ServerPurchaseOrder[] };
      if (data.ok && Array.isArray(data.orders)) {
        setServerOrders(data.orders);
      } else {
        setServerOrders((prev) =>
          prev.map((o) => (o.orderId === orderId ? { ...o, status } : o))
        );
      }
    } catch {
      setServerOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? { ...o, status } : o))
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const exportCsv = () => {
    const header = [
      'Order ID',
      'Date & Time',
      'Buyer Name',
      'Buyer Gmail',
      'Buyer Telegram',
      'App / Kit',
      'UTR',
      'Amount (INR)',
      'Status',
    ];
    const rows = filteredOrders.map((o) => [
      o.orderId,
      o.createdAt,
      o.buyerName,
      o.buyerGmail,
      o.buyerTelegram,
      o.appFocus,
      o.utr,
      String(o.amountInr),
      o.status,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `blackxera-buyers-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pythonScript = `# ${form.brandName} — Auto-Forward Directly From Your Saved Messages
# Run: pip install telethon requests && python saved_delivery.py
import time, requests
from telethon.sync import TelegramClient

API_ID = 12345678            # my.telegram.org se lein
API_HASH = "YOUR_API_HASH"   # my.telegram.org se lein
STORE_URL = "${origin}"

# "me" = aapke personal Telegram account ke Saved Messages!
SOURCE_CHAT = "me"

with TelegramClient("owner_saved_session", API_ID, API_HASH) as client:
    print("Saved Messages Auto-Deliverer Active...")
    while True:
        try:
            res = requests.get(f"{STORE_URL}/api/telegram/pending-orders", timeout=10).json()
            for order in res.get("orders", []):
                buyer = order.get("buyerTarget")
                msg_ids = [int(x) for x in order.get("messageIds", []) if str(x).isdigit()]
                if not buyer or not msg_ids:
                    continue
                client.forward_messages(buyer, msg_ids, SOURCE_CHAT)
                client.send_message(
                    buyer,
                    f"${form.brandName} — Order {order['orderId']} Confirmed!\\n"
                    f"{order.get('credentialText', '')}"
                )
                requests.post(
                    f"{STORE_URL}/api/telegram/ack-order",
                    json={"orderId": order["orderId"]},
                    timeout=10,
                )
                print(f"Sent Saved Messages kit to {buyer}")
        except Exception as err:
            print("Error:", err)
        time.sleep(5)`;

  const handleVerifyBot = async () => {
    setCheckingBot(true);
    setBotResult(null);
    try {
      const res = await fetch('/api/telegram/verify-bot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          botToken: form.botToken,
          vaultChatId: form.vaultChatId,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        botUsername?: string;
        vaultInfo?: { title?: string } | null;
        vaultError?: string | null;
        webhookConnected?: boolean;
        webhookUrl?: string;
        webhookError?: string;
      };
      if (!res.ok || !data.ok) {
        setBotResult({ ok: false, msg: data.error || 'Bot token invalid' });
      } else {
        if (data.botUsername) {
          const nextForm = { ...form, botUsername: data.botUsername || '' };
          setForm(nextForm);
          onSave(nextForm);
        }
        setHasServerBotToken(true);
        if (data.webhookConnected && data.webhookUrl) {
          setBotWebhookUrl(data.webhookUrl);
        }
        const whText = data.webhookConnected
          ? `Direct Website Webhook Connected (${data.webhookUrl}) — zero hosting needed!`
          : data.webhookError
          ? `Webhook note: ${data.webhookError}`
          : '';
        setBotResult({
          ok: !data.vaultError,
          msg: [
            data.vaultInfo?.title
              ? `Bot @${data.botUsername} & Vault "${data.vaultInfo.title}" verified.`
              : data.vaultError || `Bot @${data.botUsername} verified.`,
            whText,
          ]
            .filter(Boolean)
            .join(' '),
        });
      }
    } catch {
      setBotResult({ ok: false, msg: 'Could not reach /api/telegram/verify-bot' });
    } finally {
      setCheckingBot(false);
    }
  };

  const handleTestDispatch = async () => {
    setTestResult('Sending test delivery...');
    try {
      const res = await fetch('/api/telegram/auto-deliver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: `TEST-${Date.now().toString().slice(-4)}`,
          productTitle: `${form.brandName} Test Delivery`,
          botToken: form.botToken,
          botUsername: form.botUsername,
          vaultChatId: form.vaultChatId,
          messageIds: form.defaultMessageIds,
          buyerTarget: testTarget,
          credentialText: 'Test dispatch from Admin Panel.',
        }),
      });
      const json = await res.json();
      setTestResult(JSON.stringify(json, null, 2));
    } catch {
      setTestResult('Dispatch request failed.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-5xl bg-[#0A0B0E] border border-zinc-800 rounded-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-emerald-400" />
            <h2 className="font-display text-base font-bold text-zinc-100">
              Admin Panel · Buyers Ledger &amp; Auto-Delivery
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin panel"
            className="p-1.5 text-zinc-400 hover:text-zinc-100 rounded-lg hover:bg-zinc-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1">
          {!unlocked ? (
            <form onSubmit={handleUnlock} className="p-8 max-w-sm mx-auto space-y-4">
              <p className="text-xs text-zinc-400 text-center leading-relaxed">
                Admin password daalein aur dekhein kisne kab kharida (Gmail, TG, UTR, Time), users list aur UPI / Auto-Delivery settings manage karein.
              </p>
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Admin password (admin123)"
                className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-2.5 text-sm font-mono text-zinc-100 focus:border-emerald-500 focus:outline-none"
                required
              />
              {pinError && <p className="text-xs text-red-400">{pinError}</p>}
              <button
                type="submit"
                disabled={unlocking}
                className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold text-sm py-2.5 rounded-xl transition-colors"
              >
                {unlocking ? 'Checking...' : 'Unlock Admin Panel'}
              </button>
            </form>
          ) : (
            <div className="p-6 space-y-6">
              {/* Top KPI Metrics */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-black border border-zinc-800 rounded-2xl p-4">
                  <div className="text-[11px] text-zinc-400">Total Revenue</div>
                  <div className="font-display text-2xl font-bold text-emerald-400 tabular-nums mt-1">
                    ₹{totalRevenue}
                  </div>
                </div>
                <div className="bg-black border border-zinc-800 rounded-2xl p-4">
                  <div className="text-[11px] text-zinc-400">Total Buyers</div>
                  <div className="font-display text-2xl font-bold text-zinc-100 tabular-nums mt-1">
                    {combinedOrders.length}
                  </div>
                </div>
                <div className="bg-black border border-zinc-800 rounded-2xl p-4">
                  <div className="text-[11px] text-zinc-400">Verified Orders</div>
                  <div className="font-display text-2xl font-bold text-zinc-100 tabular-nums mt-1">
                    {verifiedCount}
                  </div>
                </div>
                <div className="bg-black border border-zinc-800 rounded-2xl p-4">
                  <div className="text-[11px] text-zinc-400">Gmail Accounts</div>
                  <div className="font-display text-2xl font-bold text-zinc-100 tabular-nums mt-1">
                    {serverUsers.length}
                  </div>
                </div>
              </div>

              {/* Admin Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-1.5 p-1 bg-black border border-zinc-800 rounded-xl overflow-x-auto">
                  {[
                    { id: 'ledger' as const, label: 'Orders & Add Order', icon: ShoppingBag },
                    { id: 'prices' as const, label: 'Prices & Pack', icon: Tag },
                    { id: 'users' as const, label: 'Gmail Users', icon: Users },
                    { id: 'delivery' as const, label: 'UPI & Bot Setup', icon: Settings },
                    { id: 'channels' as const, label: 'Add & Post Channels', icon: Megaphone },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {(activeTab === 'ledger' || activeTab === 'users') && (
                  <div className="flex items-center gap-2">
                    {activeTab === 'ledger' && (
                      <button
                        type="button"
                        onClick={() => setShowAddOrder((v) => !v)}
                        className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-emerald-500/40 text-emerald-400 text-xs font-semibold px-3 py-2 rounded-xl whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Order</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => fetchAdminLedger(pin.trim() || ownerConfig.ownerPassword)}
                      disabled={loadingLedger}
                      className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-medium px-3 py-2 rounded-xl"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${loadingLedger ? 'animate-spin' : ''}`} />
                      <span>Refresh</span>
                    </button>
                    {activeTab === 'ledger' && (
                      <button
                        type="button"
                        onClick={exportCsv}
                        disabled={filteredOrders.length === 0}
                        className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-zinc-950 text-xs font-semibold px-3 py-2 rounded-xl"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>CSV</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {activeTab === 'ledger' && (
                <div className="space-y-4">
                  {/* Add Order Manually Form */}
                  {showAddOrder && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setAddingOrder(true);
                        setAddOrderFeedback('');
                        const chosenItem =
                          FULL_MARKETPLACE_CATALOG.find((x) => x.id === mItemId) ||
                          FULL_MARKETPLACE_CATALOG[0];
                        try {
                          const res = await fetch('/api/startup/admin/add-order', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              password: pin.trim() || ownerConfig.ownerPassword,
                              adminGmail: currentUserGmail,
                              buyerName: mBuyerName.trim(),
                              buyerGmail: mBuyerGmail.trim(),
                              buyerTelegram: mBuyerTg.trim(),
                              itemId: chosenItem.id,
                              appFocus: chosenItem.title,
                              amountInr: mAmountInr,
                              utr: mUtr.trim(),
                              status: mStatus,
                            }),
                          });
                          const d = (await res.json()) as {
                            ok?: boolean;
                            error?: string;
                            order?: ServerPurchaseOrder;
                            orders?: ServerPurchaseOrder[];
                          };
                          if (!res.ok || !d.ok || !d.order) {
                            setAddOrderFeedback(d.error || 'Could not add order.');
                          } else {
                            if (Array.isArray(d.orders)) {
                              setServerOrders(d.orders);
                            } else {
                              setServerOrders((prev) => [d.order!, ...prev]);
                            }
                            if (onOrderAdded) {
                              onOrderAdded({
                                ...d.order,
                                statusMessage: 'Added manually by Owner Admin.',
                              });
                            }
                            setAddOrderFeedback(
                              `Order ${d.order.orderId} added (${d.order.status})!${d.order.deliveredDirect ? ' Telegram Bot ne files direct DM bhej di.' : ''}`
                            );
                            setMBuyerName('');
                            setMBuyerGmail('');
                            setMBuyerTg('');
                            setMUtr('');
                          }
                        } catch {
                          setAddOrderFeedback('Network error adding order.');
                        } finally {
                          setAddingOrder(false);
                        }
                      }}
                      className="bg-black border border-emerald-500/35 rounded-2xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-emerald-400">
                          Add Order Manually (Auto-Unlocks Web + Sends to Buyer Bot DM)
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowAddOrder(false)}
                          className="text-xs text-zinc-400 hover:text-zinc-200"
                        >
                          Close
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                        <div>
                          <label className="block text-[11px] text-zinc-400 mb-1">Buyer Name</label>
                          <input
                            type="text"
                            value={mBuyerName}
                            onChange={(e) => setMBuyerName(e.target.value)}
                            placeholder="Client Name"
                            className="w-full bg-[#0A0B0E] border border-zinc-800 rounded-xl px-3 py-2 text-zinc-100"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-zinc-400 mb-1">Buyer Gmail (@gmail.com)</label>
                          <input
                            type="email"
                            value={mBuyerGmail}
                            onChange={(e) => setMBuyerGmail(e.target.value)}
                            placeholder="client@gmail.com"
                            className="w-full bg-[#0A0B0E] border border-zinc-800 rounded-xl px-3 py-2 font-mono text-zinc-100"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-zinc-400 mb-1">Buyer Telegram (@handle / ID)</label>
                          <input
                            type="text"
                            value={mBuyerTg}
                            onChange={(e) => setMBuyerTg(e.target.value)}
                            placeholder="@client or 612345678"
                            className="w-full bg-[#0A0B0E] border border-zinc-800 rounded-xl px-3 py-2 font-mono text-zinc-100"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-zinc-400 mb-1">Select Product / Bundle</label>
                          <select
                            value={mItemId}
                            onChange={(e) => {
                              const nextId = e.target.value;
                              setMItemId(nextId);
                              setMAmountInr(itemPricesDraft[nextId] || 200);
                            }}
                            className="w-full bg-[#0A0B0E] border border-zinc-800 rounded-xl px-3 py-2 text-zinc-100"
                          >
                            {FULL_MARKETPLACE_CATALOG.map((it) => (
                              <option key={it.id} value={it.id}>
                                {it.title} (₹{itemPricesDraft[it.id] || it.defaultPriceInr})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] text-zinc-400 mb-1">Amount (₹)</label>
                          <input
                            type="number"
                            min={1}
                            value={mAmountInr}
                            onChange={(e) => setMAmountInr(Math.max(1, Number(e.target.value)))}
                            className="w-full bg-[#0A0B0E] border border-zinc-800 rounded-xl px-3 py-2 font-mono text-zinc-100"
                            required
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] text-zinc-400 mb-1">UTR / Ref</label>
                            <input
                              type="text"
                              value={mUtr}
                              onChange={(e) => setMUtr(e.target.value)}
                              placeholder="Optional auto"
                              className="w-full bg-[#0A0B0E] border border-zinc-800 rounded-xl px-3 py-2 font-mono text-zinc-100"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-zinc-400 mb-1">Status</label>
                            <select
                              value={mStatus}
                              onChange={(e) =>
                                setMStatus(e.target.value === 'pending' ? 'pending' : 'verified')
                              }
                              className="w-full bg-[#0A0B0E] border border-zinc-800 rounded-xl px-3 py-2 text-zinc-100"
                            >
                              <option value="verified">Verified</option>
                              <option value="pending">Pending</option>
                            </select>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="submit"
                          disabled={addingOrder}
                          className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold text-xs px-4 py-2 rounded-xl"
                        >
                          {addingOrder ? 'Saving...' : 'Create Order & Deliver'}
                        </button>
                        {addOrderFeedback && (
                          <span className="text-xs text-emerald-400">{addOrderFeedback}</span>
                        )}
                      </div>
                    </form>
                  )}

                  {/* Search & Status Filter */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search Gmail, Name, Telegram, Order ID or UTR..."
                        className="w-full bg-black border border-zinc-800 focus:border-emerald-500 rounded-xl pl-10 pr-4 py-2 text-xs text-zinc-100 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-black border border-zinc-800 rounded-xl">
                      {(['all', 'verified', 'pending', 'revoked'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatusFilter(st)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize whitespace-nowrap ${
                            statusFilter === st
                              ? 'bg-zinc-800 text-zinc-100'
                              : 'text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sales & Buyers Table */}
                  {filteredOrders.length === 0 ? (
                    <div className="bg-black border border-zinc-800 rounded-2xl p-8 text-center text-xs text-zinc-500">
                      Abhi tak koi purchase record match nahi hua. Jab koi buyer ₹200 pack kharidega to uska Name, Gmail, Telegram, UTR aur exact Date/Time yahan turant show hoga.
                    </div>
                  ) : (
                    <div className="bg-black border border-zinc-800 rounded-2xl overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-500 bg-[#07080A]">
                            <tr>
                              <th className="py-3 px-4 font-medium">Order &amp; Date/Time</th>
                              <th className="py-3 px-4 font-medium">Buyer &amp; Gmail</th>
                              <th className="py-3 px-4 font-medium">Telegram</th>
                              <th className="py-3 px-4 font-medium">Kit / App</th>
                              <th className="py-3 px-4 font-medium">UTR &amp; Fee</th>
                              <th className="py-3 px-4 font-medium text-right">Status Control</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-800/80">
                            {filteredOrders.map((order) => (
                              <tr key={order.orderId} className="hover:bg-zinc-900/40 transition-colors">
                                <td className="py-3.5 px-4 align-top">
                                  <div className="font-mono font-semibold text-zinc-100">
                                    {order.orderId}
                                  </div>
                                  <div className="text-[11px] text-emerald-400 mt-0.5 tabular-nums">
                                    {order.createdAt}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 align-top">
                                  <div className="font-medium text-zinc-100">{order.buyerName}</div>
                                  <div className="font-mono text-[11px] text-zinc-400 mt-0.5">
                                    {order.buyerGmail}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 align-top font-mono text-zinc-300">
                                  {order.buyerTelegram || '—'}
                                </td>
                                <td className="py-3.5 px-4 align-top text-zinc-300">
                                  {order.appFocus || 'Complete Kit'}
                                </td>
                                <td className="py-3.5 px-4 align-top">
                                  <div className="font-display font-bold text-zinc-100 tabular-nums">
                                    ₹{order.amountInr}
                                  </div>
                                  <div className="font-mono text-[11px] text-zinc-400 mt-0.5">
                                    UTR: {order.utr}
                                  </div>
                                  {order.status === 'pending' && (
                                    <div className="text-[10px] text-amber-400 mt-0.5">
                                      Waiting Payment Check
                                    </div>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 align-top text-right">
                                  <div className="inline-flex items-center gap-1 bg-[#0A0B0E] border border-zinc-800 rounded-lg p-1">
                                    {(['verified', 'pending', 'revoked'] as const).map((st) => {
                                      const isCur = order.status === st;
                                      const activeClass =
                                        st === 'verified'
                                          ? 'bg-emerald-500 text-zinc-950 font-semibold'
                                          : st === 'pending'
                                          ? 'bg-amber-400 text-zinc-950 font-semibold'
                                          : 'bg-red-500 text-white font-semibold';
                                      return (
                                        <button
                                          key={st}
                                          type="button"
                                          disabled={updatingOrderId === order.orderId}
                                          onClick={() => handleUpdateOrderStatus(order.orderId, st)}
                                          className={`px-2 py-1 text-[11px] rounded capitalize transition-colors ${
                                            isCur ? activeClass : 'text-zinc-400 hover:text-zinc-200'
                                          }`}
                                        >
                                          {st === 'verified' ? 'Approve' : st}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'prices' && (
                <div className="space-y-5">
                  <div className="bg-black border border-zinc-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">
                        Owner Receiving UPI ID
                      </label>
                      <input
                        type="text"
                        value={form.upiId}
                        onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                        className="w-full bg-[#0A0B0E] border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">
                        Complete All-In-One Bundle Price (₹)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={itemPricesDraft['bundle:all-in-one'] ?? form.startupPriceInr}
                        onChange={(e) => {
                          const val = Math.max(1, Number(e.target.value));
                          setItemPricesDraft((p) => ({ ...p, 'bundle:all-in-one': val }));
                          setForm((f) => ({ ...f, startupPriceInr: val }));
                        }}
                        className="w-full bg-[#0A0B0E] border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-emerald-400"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-zinc-200">
                      Individual Item Prices (Bots, Panels &amp; Websites — Synced to Web &amp; Bot Live)
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {FULL_MARKETPLACE_CATALOG.filter((x) => x.category !== 'bundle').map((item) => (
                        <div
                          key={item.id}
                          className="bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-zinc-100 truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] font-mono text-zinc-500">
                              {item.category.toUpperCase()} · Default ₹{item.defaultPriceInr}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-xs text-zinc-500">₹</span>
                            <input
                              type="number"
                              min={1}
                              value={itemPricesDraft[item.id] ?? item.defaultPriceInr}
                              onChange={(e) =>
                                setItemPricesDraft((p) => ({
                                  ...p,
                                  [item.id]: Math.max(1, Number(e.target.value)),
                                }))
                              }
                              className="w-20 bg-[#0A0B0E] border border-zinc-700 focus:border-emerald-500 rounded-lg px-2.5 py-1.5 text-xs font-mono text-zinc-100 text-right"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={savingPrices}
                      onClick={async () => {
                        setSavingPrices(true);
                        setPricesMsg('');
                        const bundleVal = itemPricesDraft['bundle:all-in-one'] || form.startupPriceInr || 200;
                        try {
                          const r = await fetch('/api/startup/admin/catalog-config', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              password: pin.trim() || ownerConfig.ownerPassword,
                              adminGmail: currentUserGmail,
                              upiId: form.upiId.trim(),
                              startupPriceInr: bundleVal,
                              itemPrices: itemPricesDraft,
                            }),
                          });
                          const d = (await r.json()) as {
                            ok?: boolean;
                            error?: string;
                            upiId?: string;
                            startupPriceInr?: number;
                            itemPrices?: Record<string, number>;
                          };
                          if (!r.ok || !d.ok) {
                            setPricesMsg(d.error || 'Could not update prices.');
                          } else {
                            const updatedConfig: StartupOwnerConfig = {
                              ...form,
                              upiId: d.upiId || form.upiId,
                              startupPriceInr: d.startupPriceInr || bundleVal,
                              itemPrices: d.itemPrices || itemPricesDraft,
                            };
                            setForm(updatedConfig);
                            onSave(updatedConfig);
                            setPricesMsg('Saare prices live update ho gaye (Website + Telegram Bot dono par)!');
                          }
                        } catch {
                          setPricesMsg('Network error updating prices.');
                        } finally {
                          setSavingPrices(false);
                        }
                      }}
                      className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold text-xs px-5 py-2.5 rounded-xl"
                    >
                      {savingPrices ? 'Saving Prices...' : 'Save All Prices Live'}
                    </button>
                    {pricesMsg && <span className="text-xs text-emerald-400">{pricesMsg}</span>}
                  </div>
                </div>
              )}

              {activeTab === 'users' && (
                <div className="space-y-4">
                  <div className="relative">
                    <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter registered Gmail users..."
                      className="w-full bg-black border border-zinc-800 focus:border-emerald-500 rounded-xl pl-10 pr-4 py-2 text-xs text-zinc-100 focus:outline-none"
                    />
                  </div>

                  {filteredUsers.length === 0 ? (
                    <div className="bg-black border border-zinc-800 rounded-2xl p-8 text-center text-xs text-zinc-500">
                      Abhi koi Gmail account registered nahi hai.
                    </div>
                  ) : (
                    <div className="bg-black border border-zinc-800 rounded-2xl overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-500 bg-[#07080A]">
                            <tr>
                              <th className="py-3 px-4 font-medium">Name</th>
                              <th className="py-3 px-4 font-medium">Gmail Address</th>
                              <th className="py-3 px-4 font-medium">Telegram</th>
                              <th className="py-3 px-4 font-medium">Joined At</th>
                              <th className="py-3 px-4 font-medium">Last Login</th>
                              <th className="py-3 px-4 font-medium text-right">Purchases</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-800/80">
                            {filteredUsers.map((usr) => {
                              const buyCount = combinedOrders.filter(
                                (o) => o.buyerGmail === usr.gmail
                              ).length;
                              return (
                                <tr key={usr.id} className="hover:bg-zinc-900/40">
                                  <td className="py-3 px-4 font-medium text-zinc-100">
                                    {usr.name}
                                  </td>
                                  <td className="py-3 px-4 font-mono text-emerald-400">
                                    {usr.gmail}
                                  </td>
                                  <td className="py-3 px-4 font-mono text-zinc-300">
                                    {usr.telegramId || '—'}
                                  </td>
                                  <td className="py-3 px-4 text-zinc-400 tabular-nums">
                                    {usr.joinedAt}
                                  </td>
                                  <td className="py-3 px-4 text-zinc-300 tabular-nums">
                                    {usr.lastLoginAt}
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono font-semibold text-zinc-100 tabular-nums">
                                    {buyCount}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'delivery' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">Brand Name</label>
                      <input
                        type="text"
                        value={form.brandName}
                        onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                        className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">Owner Username</label>
                      <input
                        type="text"
                        value={form.ownerHandle}
                        onChange={(e) => {
                          const val = e.target.value;
                          const clean = val.replace(/^@/, '').trim();
                          setForm({
                            ...form,
                            ownerHandle: val,
                            supportTelegram: clean
                              ? `https://t.me/${clean}`
                              : form.supportTelegram,
                          });
                        }}
                        className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">Owner UPI ID</label>
                      <input
                        type="text"
                        value={form.upiId}
                        onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                        className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">Startup Fee (₹)</label>
                      <input
                        type="number"
                        min={1}
                        value={form.startupPriceInr}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            startupPriceInr: Math.max(1, Number(e.target.value)),
                          })
                        }
                        className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">
                        Telegram Bot Token (@BotFather)
                      </label>
                      <input
                        type="password"
                        value={form.botToken}
                        onChange={(e) => setForm({ ...form, botToken: e.target.value })}
                        placeholder="123456:ABC..."
                        className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">Bot @Username</label>
                      <input
                        type="text"
                        value={form.botUsername}
                        onChange={(e) => setForm({ ...form, botUsername: e.target.value })}
                        className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">
                        Vault Channel ID (Forwarded from Saved Messages)
                      </label>
                      <input
                        type="text"
                        value={form.vaultChatId}
                        onChange={(e) => setForm({ ...form, vaultChatId: e.target.value })}
                        placeholder="-1001234567890"
                        className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">
                        Default Saved / Vault Message IDs
                      </label>
                      <input
                        type="text"
                        value={form.defaultMessageIds}
                        onChange={(e) =>
                          setForm({ ...form, defaultMessageIds: e.target.value })
                        }
                        placeholder="2,3,4"
                        className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">
                        Owner Telegram Chat ID (Payment Approve Buttons Sirf Yahan Aayenge)
                      </label>
                      <input
                        type="text"
                        value={ownerChatId}
                        onChange={(e) => setOwnerChatId(e.target.value)}
                        placeholder="Auto-fills when Owner sends /start to Bot (e.g. 612345678)"
                        className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                      />
                    </div>
                  </div>

                  {/* Zero-Hosting Website Bot Connection Banner */}
                  <div className="bg-black border border-emerald-500/35 rounded-2xl p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-emerald-400">
                        Owner-Only Bot Payment Approval &amp; Auto-Delivery (Zero Hosting)
                      </span>
                      <span className="text-[11px] font-mono text-zinc-300">
                        {botWebhookUrl
                          ? `Webhook Live · Owner ID: ${ownerChatId || 'Send /start to Bot'} · Vault: ${vaultFilesCount}`
                          : hasServerBotToken || form.botToken.trim()
                          ? 'Save & Connect Bot dabakar live karein'
                          : 'Add @BotFather Token below'}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      1) Owner apne Telegram (<span className="font-mono text-zinc-200">{form.ownerHandle}</span>) se Bot ko <span className="font-mono text-emerald-300">/start</span> ya <span className="font-mono text-emerald-300">/owner</span> bhejein (ya Chat ID upar daalkar Save dabayein). 2) Jab bhi koi ₹{form.startupPriceInr} pay karega, approve request button (<span className="text-zinc-200">Approve &amp; Send Full Kit</span>) sirf aapke Bot DM me aayega. 3) Aapke Approve dabate hi Bot client ko saare panel links, guides aur files khud bhej dega!
                    </p>
                  </div>

                  {/* Secret Panel Links & Saved Messages Kit Editor */}
                  <div className="pt-4 border-t border-zinc-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-xs font-semibold text-zinc-100">
                        Secret Panel Links &amp; Saved Messages Kit (Buyer Ko Payment Approve Ke Baad Bot Directly Bhejega)
                      </label>
                      <span className="text-[11px] text-emerald-400 font-medium shrink-0">
                        Hidden From Public Site
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Agar blank chhodenge to default real wholesale panel links (JAP, Peakerr, 5SIM, SMS-Activate, @SpamBot) aur basic guide auto-send hoga. Apne custom panel links, VIP groups ya private notes bhejne ke liye yahan likhein:
                    </p>
                    <textarea
                      rows={5}
                      value={customDeliveryPayload}
                      onChange={(e) => setCustomDeliveryPayload(e.target.value)}
                      placeholder={'Example:\n1) Best SMM Panel: https://justanotherpanel.com (Use 30D Non-Drop Refill)\n2) Cheap OTP Panel: https://5sim.net\n3) Basic Use: Pehle ₹50 test deposit karein...'}
                      className="w-full bg-black border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs font-mono text-zinc-100 focus:outline-none leading-relaxed"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={async () => {
                        setOwnerSaveMsg('');
                        setOwnerBotTestMsg('');
                        let nextConfig = form;
                        try {
                          const r = await fetch('/api/startup/admin/payment-config', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              password: pin.trim() || ownerConfig.ownerPassword,
                              adminGmail: currentUserGmail,
                              telegramBotToken: form.botToken,
                              telegramBotUsername: form.botUsername,
                              telegramVaultChatId: form.vaultChatId,
                              telegramDefaultMsgIds: form.defaultMessageIds,
                              ownerChatId: ownerChatId.trim(),
                              broadcastChannels: channelsInput.trim(),
                              customDeliveryPayload,
                              upiId: form.upiId.trim(),
                              startupPriceInr: form.startupPriceInr,
                            }),
                          });
                          const d = (await r.json()) as {
                            ok?: boolean;
                            webhookConnected?: boolean;
                            webhookUrl?: string;
                            webhookError?: string;
                            botUsername?: string;
                            ownerChatId?: string;
                          };
                          if (d.ok) {
                            if (d.botUsername) {
                              nextConfig = {
                                ...form,
                                botUsername: d.botUsername,
                                broadcastChannels: channelsInput.trim(),
                              };
                              setForm(nextConfig);
                            } else {
                              nextConfig = { ...form, broadcastChannels: channelsInput.trim() };
                            }
                            if (d.ownerChatId) {
                              setOwnerChatId(d.ownerChatId);
                            }
                            if (d.webhookConnected && d.webhookUrl) {
                              setBotWebhookUrl(dataFallbackUrl(d.webhookUrl));
                            }
                            setHasServerBotToken(Boolean(form.botToken.trim() || hasServerBotToken));
                            setOwnerSaveMsg(
                              d.webhookConnected
                                ? `Saved & Bot @${d.botUsername || form.botUsername} connected live (Approve buttons ready)!`
                                : d.webhookError
                                ? `Saved! (${d.webhookError})`
                                : 'Owner settings & secret panel links saved!'
                            );
                          } else {
                            nextConfig = { ...form, broadcastChannels: channelsInput.trim() };
                            setOwnerSaveMsg('Saved locally (server rejected auth).');
                          }
                        } catch {
                          nextConfig = { ...form, broadcastChannels: channelsInput.trim() };
                          setOwnerSaveMsg('Saved locally.');
                        }
                        onSave(nextConfig);
                      }}
                      className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2.5 px-5 rounded-xl"
                    >
                      Save &amp; Connect Bot to Website
                    </button>
                    <button
                      type="button"
                      disabled={checkingBot || !form.botToken.trim()}
                      onClick={handleVerifyBot}
                      className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-45 border border-zinc-700 text-zinc-100 text-xs font-medium py-2.5 px-4 rounded-xl"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 text-emerald-400 ${
                          checkingBot ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Verify &amp; Connect Webhook Live</span>
                    </button>
                    <button
                      type="button"
                      disabled={testingOwnerBot}
                      onClick={async () => {
                        setTestingOwnerBot(true);
                        setOwnerBotTestMsg('');
                        try {
                          if (ownerChatId.trim()) {
                            await fetch('/api/startup/admin/payment-config', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                password: pin.trim() || ownerConfig.ownerPassword,
                                adminGmail: currentUserGmail,
                                ownerChatId: ownerChatId.trim(),
                              }),
                            });
                          }
                          const res = await fetch('/api/startup/admin/test-owner-bot', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              password: pin.trim() || ownerConfig.ownerPassword,
                              adminGmail: currentUserGmail,
                            }),
                          });
                          const d = (await res.json()) as {
                            ok?: boolean;
                            error?: string;
                            ownerChatId?: string;
                          };
                          if (d.ok) {
                            setOwnerBotTestMsg(
                              `Test Approve alert Owner TG (${d.ownerChatId}) par bhej diya gaya!`
                            );
                          } else {
                            setOwnerBotTestMsg(d.error || 'Could not send Owner alert.');
                          }
                        } catch {
                          setOwnerBotTestMsg('Network error testing Owner Bot alert.');
                        } finally {
                          setTestingOwnerBot(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-45 border border-emerald-500/40 text-emerald-400 text-xs font-medium py-2.5 px-4 rounded-xl"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {testingOwnerBot ? 'Sending...' : 'Test Owner Approve Alert'}
                      </span>
                    </button>
                    {ownerSaveMsg && (
                      <span className="text-xs text-emerald-400">{ownerSaveMsg}</span>
                    )}
                    {ownerBotTestMsg && (
                      <span className="text-xs text-amber-300">{ownerBotTestMsg}</span>
                    )}
                  </div>

                  {/* Real Payment Auto-Verification (Gmail IMAP + Phone Webhook) */}
                  <div className="pt-4 border-t border-zinc-800 space-y-3">
                    <div>
                      <div className="text-xs font-semibold text-zinc-100">
                        Automatic Real Payment Verification (Payment Aane Par Hi Approve)
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                        Jab tak FamPay/Bank email (IMAP) ya phone notification webhook match na ho, orders <span className="text-amber-400 font-medium">Pending</span> rahenge aur aap yahan Admin Panel me <span className="text-emerald-400 font-medium">Approve</span> dabakar unlock kar sakte hain.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs text-zinc-400 mb-1">
                          Alert Gmail (IMAP Inbox)
                        </label>
                        <input
                          type="email"
                          value={imapEmail}
                          onChange={(e) => setImapEmail(e.target.value)}
                          placeholder="alerts@gmail.com"
                          className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-zinc-400 mb-1">
                          16-Digit Google App Password {hasImapPassword ? '(Saved)' : ''}
                        </label>
                        <input
                          type="password"
                          value={imapAppPassword}
                          onChange={(e) => setImapAppPassword(e.target.value)}
                          placeholder="abcd efgh ijkl mnop"
                          className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-zinc-400 mb-1">
                          MacroDroid Webhook Secret
                        </label>
                        <input
                          type="text"
                          value={webhookSecret}
                          onChange={(e) => setWebhookSecret(e.target.value)}
                          className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-[11px] font-mono text-zinc-400 truncate max-w-full">
                        Webhook URL: {origin}/api/startup/payment-webhook?secret={webhookSecret}
                      </div>
                      <button
                        type="button"
                        disabled={savingPayCfg}
                        onClick={async () => {
                          setSavingPayCfg(true);
                          setPayCfgMsg('');
                          try {
                            const r = await fetch('/api/startup/admin/payment-config', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                password: pin.trim() || ownerConfig.ownerPassword,
                                adminGmail: currentUserGmail,
                                imapEmail,
                                imapAppPassword,
                                webhookSecret,
                              }),
                            });
                            const d = (await r.json()) as { ok?: boolean; error?: string };
                            setPayCfgMsg(
                              d.ok
                                ? 'Payment auto-verification settings saved.'
                                : d.error || 'Failed to save.'
                            );
                            if (d.ok && imapAppPassword) setHasImapPassword(true);
                          } catch {
                            setPayCfgMsg('Network error.');
                          } finally {
                            setSavingPayCfg(false);
                          }
                        }}
                        className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-emerald-400 text-xs font-semibold px-4 py-2 rounded-xl"
                      >
                        {savingPayCfg ? 'Saving...' : 'Save Payment Auto-Verify'}
                      </button>
                    </div>
                    {payCfgMsg && <div className="text-xs text-emerald-400">{payCfgMsg}</div>}
                  </div>

                  {botResult && (
                    <div
                      className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-center gap-2 ${
                        botResult.ok
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                      }`}
                    >
                      {botResult.ok ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                      )}
                      <span>{botResult.msg}</span>
                    </div>
                  )}

                  <div className="pt-3 border-t border-zinc-800 space-y-3">
                    <div className="text-xs font-semibold text-zinc-200">
                      Test Live Auto-Delivery to Any TG Chat ID
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        value={testTarget}
                        onChange={(e) => setTestTarget(e.target.value)}
                        placeholder="Buyer Numeric Chat ID (e.g. 612345678)"
                        className="flex-1 bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                      />
                      <button
                        type="button"
                        onClick={handleTestDispatch}
                        className="inline-flex items-center justify-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-emerald-400 text-xs font-semibold px-4 py-2 rounded-xl"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send Test Files</span>
                      </button>
                    </div>
                    {testResult && (
                      <pre className="bg-black border border-zinc-800 rounded-xl p-3 text-[11px] font-mono text-zinc-300 overflow-x-auto max-h-32">
                        {testResult}
                      </pre>
                    )}
                  </div>

                  <div className="pt-3 border-t border-zinc-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-400">
                        Optional Offline Userbot (Only If Not Using Website-Connected Bot Above)
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(pythonScript);
                            setCopiedPy(true);
                            window.setTimeout(() => setCopiedPy(false), 1600);
                          }}
                          className="inline-flex items-center gap-1 bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs px-3 py-1.5 rounded-lg"
                        >
                          {copiedPy ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedPy ? 'Copied' : 'Copy'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const blob = new Blob([pythonScript], { type: 'text/plain' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'saved_delivery.py';
                            a.click();
                            URL.revokeObjectURL(url);
                          }}
                          className="inline-flex items-center gap-1 bg-emerald-500 text-zinc-950 font-semibold text-xs px-3 py-1.5 rounded-lg"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download .py</span>
                        </button>
                      </div>
                    </div>
                    <pre className="bg-black border border-zinc-800 rounded-xl p-3 text-[11px] font-mono text-zinc-400 overflow-x-auto max-h-44">
                      {pythonScript}
                    </pre>
                  </div>

                  {/* Permanent Vercel Env Vars Helper */}
                  <div className="pt-3 border-t border-zinc-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-200">
                        Permanent Vercel Env Vars (Optional — Cold Start Ke Baad Bhi Bot Live Rahega)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const envText = [
                            `TELEGRAM_BOT_TOKEN=${form.botToken.trim() || 'YOUR_BOTFATHER_TOKEN'}`,
                            `TELEGRAM_BOT_USERNAME=${form.botUsername.trim().replace(/^@/, '') || 'YOUR_BOT_USERNAME'}`,
                            `OWNER_CHAT_ID=${ownerChatId.trim() || 'YOUR_NUMERIC_TG_ID'}`,
                            `TELEGRAM_BROADCAST_CHANNELS=${channelsInput.trim() || '@yourchannel1,@yourchannel2'}`,
                          ].join('\n');
                          navigator.clipboard?.writeText(envText);
                          setCopiedEnvSnippet(true);
                          window.setTimeout(() => setCopiedEnvSnippet(false), 1600);
                        }}
                        className="inline-flex items-center gap-1 bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs px-3 py-1.5 rounded-lg"
                      >
                        {copiedEnvSnippet ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedEnvSnippet ? 'Copied Env Vars' : 'Copy Vercel Env Vars'}</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Agar aap Vercel Project → Settings → Environment Variables me yeh 4 values daal denge to server restart par bhi token kabhi reset nahi hoga.
                    </p>
                  </div>
                </div>
              )}

              {activeTab === 'channels' && (
                <div className="space-y-5">
                  <div className="bg-black border border-emerald-500/35 rounded-2xl p-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                      <Megaphone className="w-4 h-4 shrink-0" />
                      <span>1-Click Website Auto-Poster (Saare Telegram Channels Me Ek Sath Post Karein)</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Mobile ka access dene ki koi zaroorat nahi hai (aur safety ke liye kisi ko phone access kabhi mat dein). Bas apne Telegram Bot (<span className="font-mono text-zinc-200">{form.botUsername ? `@${form.botUsername.replace(/^@/, '')}` : 'UPI & Setup tab me save karein'}</span>) ko apne sabhi channels me <span className="text-zinc-200 font-medium">Admin (Post Messages)</span> bana dein — website aur Bot dono jagah se 1-click me saare channels me promo post ho jayegi!
                    </p>
                  </div>

                  {/* Known / Auto-detected channels */}
                  <div className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-200">
                        Auto-Detected Bot Channels ({knownChannels.length})
                      </span>
                      {knownChannels.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const list = knownChannels
                              .map((c) => (c.username ? `@${c.username.replace(/^@/, '')}` : c.chatId))
                              .join('\n');
                            setChannelsInput(list);
                          }}
                          className="text-xs text-emerald-400 hover:underline font-medium"
                        >
                          Use Detected Channels
                        </button>
                      )}
                    </div>
                    {knownChannels.length === 0 ? (
                      <p className="text-[11px] text-zinc-500">
                        Abhi koi channel auto-detect nahi hua. Bot ko channel me Admin banayein ya neeche seedha `@channelusername` / `-100channelid` likhein (Bot DM me <span className="font-mono text-zinc-300">/addchannel @username</span> bhi bhej sakte hain).
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {knownChannels.map((ch) => {
                          const target = ch.username ? `@${ch.username.replace(/^@/, '')}` : ch.chatId;
                          return (
                            <button
                              key={ch.chatId}
                              type="button"
                              onClick={() => {
                                const lines = channelsInput
                                  .split(/[\n,]+/)
                                  .map((s) => s.trim())
                                  .filter(Boolean);
                                if (!lines.includes(target)) {
                                  setChannelsInput([...lines, target].join('\n'));
                                }
                              }}
                              className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-zinc-200 px-3 py-1.5 rounded-lg"
                            >
                              <span>{ch.title}</span>
                              <span className="font-mono text-emerald-400">{target}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">
                        Website URL (Button + Post Link)
                      </label>
                      <div className="relative">
                        <Globe className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="url"
                          value={websiteUrlInput}
                          onChange={(e) => setWebsiteUrlInput(e.target.value)}
                          className="w-full bg-black border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-xs font-mono text-zinc-100 focus:border-emerald-500 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">
                        Telegram Channels (Ek line me ek `@channel` ya `-100...` ID)
                      </label>
                      <textarea
                        rows={3}
                        value={channelsInput}
                        onChange={(e) => setChannelsInput(e.target.value)}
                        placeholder={'@yourchannel1\n@yourchannel2\n-1001234567890'}
                        className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">
                      Optional Promotional Post Text (Khali chhodenge to default BlackXera Startup + 6 Bots post jayega)
                    </label>
                    <textarea
                      rows={4}
                      value={promoMessageText}
                      onChange={(e) => setPromoMessageText(e.target.value)}
                      placeholder={`🚀 BlackXera Complete Digital Seller Startup (₹${form.startupPriceInr}) + 6 BlackX Era Bot Files Live!\nWebsite: ${websiteUrlInput}`}
                      className="w-full bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={broadcasting}
                      onClick={async () => {
                        setBroadcasting(true);
                        setBroadcastError('');
                        setBroadcastSummary('');
                        setBroadcastResults([]);
                        try {
                          const res = await fetch('/api/startup/admin/broadcast-channels', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              password: pin.trim() || ownerConfig.ownerPassword,
                              adminGmail: currentUserGmail,
                              channels: channelsInput.trim(),
                              websiteUrl: websiteUrlInput.trim(),
                              customMessage: promoMessageText.trim(),
                              botToken: form.botToken.trim(),
                            }),
                          });
                          const data = (await res.json()) as {
                            ok?: boolean;
                            error?: string;
                            summary?: string;
                            results?: Array<{ channel: string; ok: boolean; error?: string }>;
                          };
                          if (!res.ok || !data.ok) {
                            setBroadcastError(data.error || 'Channel broadcast failed.');
                          } else {
                            setBroadcastSummary(data.summary || 'Channels me post bhej diya gaya!');
                            setBroadcastResults(Array.isArray(data.results) ? data.results : []);
                            onSave({ ...form, broadcastChannels: channelsInput.trim() });
                          }
                        } catch {
                          setBroadcastError('Network error while posting to channels.');
                        } finally {
                          setBroadcasting(false);
                        }
                      }}
                      className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold text-xs py-2.5 px-5 rounded-xl"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{broadcasting ? 'Posting...' : 'Post Website to All Channels Now'}</span>
                    </button>

                    <a
                      href={`https://t.me/share/url?url=${encodeURIComponent(websiteUrlInput)}&text=${encodeURIComponent(
                        promoMessageText.trim() ||
                          `🚀 ${form.brandName} — Only ₹${form.startupPriceInr} Full Startup + 6 BlackX Era Bot Files Live!\nCheck here: ${websiteUrlInput}`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs font-medium py-2.5 px-4 rounded-xl"
                    >
                      <Megaphone className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Share via Telegram App</span>
                    </a>
                  </div>

                  {broadcastError && (
                    <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
                      {broadcastError}
                    </div>
                  )}

                  {broadcastSummary && (
                    <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 space-y-2 text-xs">
                      <div className="font-semibold text-emerald-300">{broadcastSummary}</div>
                      {broadcastResults.length > 0 && (
                        <ul className="space-y-1 font-mono text-[11px] text-zinc-300">
                          {broadcastResults.map((r) => (
                            <li key={r.channel}>
                              {r.ok ? '✅' : '❌'} {r.channel}
                              {r.error ? ` — ${r.error}` : ' — Posted!'}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

function dataFallbackUrl(url?: string): string {
  return url || '';
}

