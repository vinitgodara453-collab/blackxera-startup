import React, { useState } from 'react';
import {
  Rocket,
  Users,
  UserPlus,
  ShieldCheck,
  Send,
  Bot,
  Calculator,
  Download,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Layers,
  Lock,
  Globe,
  RefreshCw,
  FolderArchive,
  Play,
} from 'lucide-react';
import setupBannerImg from '../../assets/images/setup_hub_command_banner_1796316108863.jpg';
import {
  SmmApiProviderConfig,
  SmmPackage,
  StoreConfig,
  StoreTab,
  TelegramVaultConfig,
} from '../../types/store';

type SetupSubTab =
  | 'blueprint'
  | 'members'
  | 'tg_panel'
  | 'vault'
  | 'pfp_link';

interface SellerSetupHubViewProps {
  config: StoreConfig;
  smmApi: SmmApiProviderConfig;
  vaultConfig: TelegramVaultConfig;
  sourcePackages: SmmPackage[];
  onSaveVaultConfig: (cfg: TelegramVaultConfig) => void;
  onSaveSmmApi: (cfg: SmmApiProviderConfig) => void;
  onSaveConfig: (cfg: StoreConfig) => void;
  onOpenPfpStudio: () => void;
  onNavigateTab: (tab: StoreTab) => void;
}

export const SellerSetupHubView: React.FC<SellerSetupHubViewProps> = ({
  config,
  smmApi,
  vaultConfig,
  sourcePackages,
  onSaveVaultConfig,
  onSaveSmmApi,
  onSaveConfig,
  onOpenPfpStudio,
  onNavigateTab,
}) => {
  const [subTab, setSubTab] = useState<SetupSubTab>('blueprint');
  const [bannerFailed, setBannerFailed] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Blueprint Setup Wizard State
  const [wizStoreName, setWizStoreName] = useState(config.storeName);
  const [wizUpi, setWizUpi] = useState(config.upiId);
  const [wizBotToken, setWizBotToken] = useState(vaultConfig.botToken);
  const [wizBotUser, setWizBotUser] = useState(vaultConfig.botUsername);
  const [wizVaultId, setWizVaultId] = useState(vaultConfig.vaultChatId);
  const [wizMsgIds, setWizMsgIds] = useState(vaultConfig.defaultMessageIds);
  const [wizMode, setWizMode] = useState<TelegramVaultConfig['mode']>(vaultConfig.mode);

  // Live Bot Verification State
  const [botChecking, setBotChecking] = useState(false);
  const [botVerifyResult, setBotVerifyResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Members & Fake Members Profit Calculator + SMM Checker
  const [calcQty, setCalcQty] = useState(1000);
  const [calcBuyRate, setCalcBuyRate] = useState(38);
  const [calcSellRate, setCalcSellRate] = useState(90);
  const [smmUrlInput, setSmmUrlInput] = useState(smmApi.apiUrl);
  const [smmKeyInput, setSmmKeyInput] = useState(smmApi.apiKey);
  const [smmLoading, setSmmLoading] = useState(false);
  const [smmCheckOutput, setSmmCheckOutput] = useState<string | null>(null);

  // Vault Test Dispatch State
  const [testBuyerId, setTestBuyerId] = useState('');
  const [testMsgIds, setTestMsgIds] = useState(vaultConfig.defaultMessageIds || '2,3');
  const [testLoading, setTestLoading] = useState(false);
  const [testOutput, setTestOutput] = useState<string | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://blackxera.store';

  const copyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(id);
    window.setTimeout(() => setCopiedKey((cur) => (cur === id ? null : cur)), 1800);
  };

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveWizard = () => {
    onSaveConfig({
      ...config,
      storeName: wizStoreName.trim() || config.storeName,
      upiId: wizUpi.trim() || config.upiId,
    });
    onSaveVaultConfig({
      ...vaultConfig,
      enabled: true,
      mode: wizMode,
      botToken: wizBotToken.trim(),
      botUsername: wizBotUser.replace(/^@/, '').trim() || 'BlackXeraDeliveryBot',
      vaultChatId: wizVaultId.trim() || '-100',
      defaultMessageIds: wizMsgIds.trim() || '2,3',
    });
  };

  const handleVerifyBotLive = async () => {
    setBotChecking(true);
    setBotVerifyResult(null);
    try {
      const res = await fetch('/api/telegram/verify-bot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          botToken: wizBotToken,
          vaultChatId: wizVaultId,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        botUsername?: string;
        vaultInfo?: { title?: string } | null;
        vaultError?: string | null;
      };
      if (!res.ok || !data.ok) {
        setBotVerifyResult({
          ok: false,
          message: data.error || 'Bot token invalid.',
        });
      } else {
        if (data.botUsername) setWizBotUser(data.botUsername);
        const vaultMsg = data.vaultInfo?.title
          ? `Vault connected: "${data.vaultInfo.title}".`
          : data.vaultError
          ? `Bot verified (@${data.botUsername}), Vault note: ${data.vaultError}`
          : `Bot verified: @${data.botUsername}.`;
        setBotVerifyResult({
          ok: !data.vaultError,
          message: vaultMsg,
        });
      }
    } catch {
      setBotVerifyResult({ ok: false, message: 'Network error contacting /api/telegram/verify-bot' });
    } finally {
      setBotChecking(false);
    }
  };

  const handleCheckSmmLive = async (action: 'balance' | 'services') => {
    setSmmLoading(true);
    setSmmCheckOutput(null);
    try {
      const res = await fetch('/api/smm/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiUrl: smmUrlInput,
          apiKey: smmKeyInput,
          action,
        }),
      });
      const json = await res.json();
      setSmmCheckOutput(JSON.stringify(json, null, 2));
      if (json.ok) {
        onSaveSmmApi({
          ...smmApi,
          apiUrl: smmUrlInput,
          apiKey: smmKeyInput,
          connected: true,
        });
      }
    } catch {
      setSmmCheckOutput('Failed to reach /api/smm/check');
    } finally {
      setSmmLoading(false);
    }
  };

  const handleTestVaultDispatch = async () => {
    setTestLoading(true);
    setTestOutput(null);
    try {
      const res = await fetch('/api/telegram/auto-deliver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: `TEST-${Date.now().toString().slice(-4)}`,
          productTitle: 'BlackXera Test Kit',
          botToken: wizBotToken,
          botUsername: wizBotUser,
          vaultChatId: wizVaultId,
          messageIds: testMsgIds,
          buyerTarget: testBuyerId,
          credentialText: 'Test auto-delivery triggered from Seller Setup Hub.',
        }),
      });
      const json = await res.json();
      setTestOutput(JSON.stringify(json, null, 2));
    } catch {
      setTestOutput('Dispatch error calling /api/telegram/auto-deliver');
    } finally {
      setTestLoading(false);
    }
  };

  // Margin math
  const costInr = Math.round(((calcQty / 1000) * calcBuyRate) * 100) / 100;
  const revenueInr = Math.round(((calcQty / 1000) * calcSellRate) * 100) / 100;
  const profitInr = Math.round((revenueInr - costInr) * 100) / 100;
  const marginPct = revenueInr > 0 ? Math.round((profitInr / revenueInr) * 100) : 0;

  const envBundleText = `# ${wizStoreName} — Full Launch Environment
STORE_NAME="${wizStoreName}"
UPI_ID="${wizUpi}"
MIN_DEPOSIT_INR=${config.minDepositInr}
TG_BOT_TOKEN="${wizBotToken || 'PASTE_BOTFATHER_TOKEN'}"
TG_BOT_USERNAME="${wizBotUser}"
TG_VAULT_CHAT_ID="${wizVaultId}"
TG_VAULT_DEFAULT_MSG_IDS="${wizMsgIds}"
SMM_API_URL="${smmUrlInput}"
SMM_API_KEY="${smmKeyInput || 'PASTE_SMM_API_V2_KEY'}"
ADMIN_PASSWORD="${config.adminPassword}"`;

  const savedMessagesPythonScript = `# ${wizStoreName} — Auto-Delivery Dispatcher (Saved Messages + Vault Channel)
# Install once: pip install telethon requests
import time, requests
from telethon.sync import TelegramClient

API_ID = 12345678            # my.telegram.org se apna api_id dalein
API_HASH = "YOUR_API_HASH"   # my.telegram.org se apna api_hash dalein
STORE_API = "${origin}"

# Jis Saved Messages (ya Private Vault) ke messages auto-forward karne hain:
SOURCE_CHAT = "me"           # "me" = aapke account ke Saved Messages

with TelegramClient("blackxera_owner_session", API_ID, API_HASH) as client:
    print("Connected to Saved Messages Auto-Deliverer...")
    while True:
        try:
            r = requests.get(f"{STORE_API}/api/telegram/pending-orders", timeout=10).json()
            for order in r.get("orders", []):
                buyer = order.get("buyerTarget")
                msg_ids = [int(x) for x in order.get("messageIds", []) if str(x).isdigit()]
                if not buyer or not msg_ids:
                    continue
                # Automatic Saved Messages se buyer ke TG par forward:
                client.forward_messages(buyer, msg_ids, SOURCE_CHAT)
                client.send_message(
                    buyer,
                    f"Order {order['orderId']} Confirmed ({order['productTitle']})!\\n"
                    f"{order.get('credentialText', '')}"
                )
                requests.post(
                    f"{STORE_API}/api/telegram/ack-order",
                    json={"orderId": order["orderId"]},
                    timeout=10,
                )
                print(f"Delivered {order['orderId']} to {buyer}")
        except Exception as exc:
            print("Poll error:", exc)
        time.sleep(5)`;

  const tabs: {
    id: SetupSubTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'blueprint', label: 'Launch Setup', icon: Rocket },
    { id: 'members', label: 'Members & Fake Members', icon: Users },
    { id: 'tg_panel', label: 'TG Account Panel', icon: Layers },
    { id: 'vault', label: 'Saved Msg Auto-Delivery', icon: Send },
    { id: 'pfp_link', label: 'Selling Kits & PFP', icon: Bot },
  ];

  return (
    <div className="space-y-8">
      {/* Premium Architectural Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-zinc-800/90 bg-[#0A0A0D]">
        {!bannerFailed ? (
          <img
            src={setupBannerImg}
            alt="BlackXera seller launch hardware and obsidian command console"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#060608] via-[#0C1612] to-[#060608]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#060608] via-[#060608]/90 to-[#060608]/45" />

        <div className="relative z-10 px-6 py-8 sm:px-10 sm:py-11 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-medium text-emerald-400">
              {config.storeName} · Complete Seller Business Academy &amp; Auto-Delivery
            </div>
            <h1
              className="font-display font-bold text-zinc-100 leading-tight"
              style={{ fontSize: 'clamp(1.75rem, 3.4vw, 2.75rem)', textWrap: 'balance' }}
            >
              Launch your selling setup &amp;{' '}
              <span className="text-emerald-400">auto-deliver from Telegram</span>
            </h1>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Learn exact workflows for adding real &amp; panel members, operating TG account panels (TData/Session/2FA), and connecting Saved Messages or Vault Channels for instant auto-delivery on every purchase.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenPfpStudio}
              className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs sm:text-sm py-2.5 px-5 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <span>Open Selling PFP Studio</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('admin')}
              className="inline-flex items-center gap-2 bg-[#121318] hover:bg-zinc-800 border border-zinc-700/80 text-zinc-100 font-medium text-xs sm:text-sm py-2.5 px-4 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <Lock className="w-4 h-4 text-emerald-400" />
              <span>Admin Console</span>
            </button>
          </div>
        </div>
      </section>

      {/* Segmented Interactive Sub-Navigation */}
      <div className="flex items-center gap-1.5 p-1.5 bg-[#0D0E12] border border-zinc-800 rounded-xl overflow-x-auto">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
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

      {/* TAB 1: LAUNCH SETUP WIZARD */}
      {subTab === 'blueprint' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <Rocket className="w-5 h-5 text-emerald-400" />
              <div>
                <h2 className="font-display text-lg font-bold text-zinc-100">
                  1-Click Seller Store &amp; Auto-Delivery Config
                </h2>
                <p className="text-xs text-zinc-400">
                  Configure your own branding, UPI ID, and Telegram Bot Vault right here — applies live to the store and generates your deploy files.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Your Store Name</label>
                <input
                  type="text"
                  value={wizStoreName}
                  onChange={(e) => setWizStoreName(e.target.value)}
                  className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm text-zinc-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Owner UPI ID (₹100 Min)</label>
                <input
                  type="text"
                  value={wizUpi}
                  onChange={(e) => setWizUpi(e.target.value)}
                  className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm font-mono text-zinc-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Telegram Bot Token (@BotFather)</label>
                <input
                  type="password"
                  value={wizBotToken}
                  onChange={(e) => setWizBotToken(e.target.value)}
                  placeholder="123456:ABC-DEF..."
                  className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm font-mono text-zinc-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Delivery Bot @Username</label>
                <input
                  type="text"
                  value={wizBotUser}
                  onChange={(e) => setWizBotUser(e.target.value)}
                  placeholder="BlackXeraDeliveryBot"
                  className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm font-mono text-zinc-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Vault Channel ID (Forwarded from Saved Msg)
                </label>
                <input
                  type="text"
                  value={wizVaultId}
                  onChange={(e) => setWizVaultId(e.target.value)}
                  placeholder="-1001234567890"
                  className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm font-mono text-zinc-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Default Vault / Saved Message IDs
                </label>
                <input
                  type="text"
                  value={wizMsgIds}
                  onChange={(e) => setWizMsgIds(e.target.value)}
                  placeholder="2,3,4"
                  className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm font-mono text-zinc-100 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSaveWizard}
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2.5 px-5 rounded-xl transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Apply &amp; Enable Auto-Delivery</span>
              </button>

              <button
                type="button"
                onClick={handleVerifyBotLive}
                disabled={botChecking || !wizBotToken.trim()}
                className="inline-flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-45 border border-zinc-700 text-zinc-100 font-medium text-xs py-2.5 px-4 rounded-xl transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${botChecking ? 'animate-spin' : ''}`} />
                <span>Verify Bot &amp; Vault Live</span>
              </button>
            </div>

            {botVerifyResult && (
              <div
                className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2.5 ${
                  botVerifyResult.ok
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                }`}
              >
                {botVerifyResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                <span>{botVerifyResult.message}</span>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 space-y-5">
            <div>
              <h3 className="font-display text-base font-bold text-zinc-100">
                4-Step Seller Launch Checklist
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Har naya banda in 4 steps se apna digital store chaloo kar sakta hai:
              </p>
            </div>

            <div className="divide-y divide-zinc-800/80 text-xs">
              {[
                {
                  step: '01. Bot & Vault Ready Karein',
                  desc: '@BotFather se bot token lein aur apna Private Vault Channel banakar Saved Messages ke files wahan forward karein.',
                  icon: Bot,
                },
                {
                  step: '02. UPI & SMM / OTP Keys Dalen',
                  desc: 'Admin Panel me apna UPI ID, SMM Panel API v2 key (members/likes ke liye) aur OTP API key save karein.',
                  icon: ShieldCheck,
                },
                {
                  step: '03. Margin & Rates Set Karein',
                  desc: 'Stock & Digital tab me buying rate se +30% to +120% margin rakh kar Selling Price set karein.',
                  icon: Calculator,
                },
                {
                  step: '04. PFP & Store Link Share Karein',
                  desc: 'Selling PFP Studio se HD poster download karke Telegram bio/channel me lagayen — har order par auto delivery chalegi.',
                  icon: Send,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className="py-3.5 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-semibold text-zinc-100">{item.step}</div>
                      <p className="text-zinc-400 leading-relaxed mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2 border-t border-zinc-800/80">
              <button
                type="button"
                onClick={() => downloadFile('.env.blackxera', envBundleText)}
                className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs font-medium px-3.5 py-2 rounded-xl"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Download .env</span>
              </button>
              <button
                type="button"
                onClick={() => copyText('env', envBundleText)}
                className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs font-medium px-3.5 py-2 rounded-xl"
              >
                {copiedKey === 'env' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-emerald-400" />
                )}
                <span>{copiedKey === 'env' ? 'Copied .env' : 'Copy Config'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: REAL MEMBERS & FAKE/PANEL MEMBERS GUIDE + CALCULATOR */}
      {subTab === 'members' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Real Members Method */}
            <div className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <UserPlus className="w-5 h-5 text-emerald-400" />
                <div>
                  <h2 className="font-display text-lg font-bold text-zinc-100">
                    01. Real / Organic Members Add Kaise Karein
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Active users laane ke 3 safe tareeke jo channel ya group ban nahi hone dete
                  </p>
                </div>
              </div>

              <div className="divide-y divide-zinc-800/80 text-xs">
                <div className="py-3 space-y-1">
                  <div className="font-semibold text-zinc-100">
                    Method A: Group-to-Group Safe Adding (Aged TG Accounts)
                  </div>
                  <p className="text-zinc-400 leading-relaxed">
                    Server 1 se 2–6 month aged accounts lein. Ek account se din me sirf <span className="text-emerald-400 font-mono">15–20</span> active users ko target niche group me add karein (har invite ke beech <span className="font-mono text-zinc-200">45–90 sec</span> delay rakhein). Isse PeerFlood/Limit nahi lagta.
                  </p>
                </div>
                <div className="py-3 space-y-1">
                  <div className="font-semibold text-zinc-100">
                    Method B: Giveaway / Force-Join Bot Funnel
                  </div>
                  <p className="text-zinc-400 leading-relaxed">
                    Apne Store Bot me <span className="font-mono text-zinc-200">Join Channel Required</span> check lagayein — jab bhi user free demo code ya redeem balance claim karega, wo pehle aapke channel me real member bankar join hoga.
                  </p>
                </div>
                <div className="py-3 space-y-1">
                  <div className="font-semibold text-zinc-100">
                    Method C: Cross-Promotion &amp; Targeted SMM Real Ads
                  </div>
                  <p className="text-zinc-400 leading-relaxed">
                    Telegram Ads ya niche channels me pinned post promotions lagayein — real buyers sirf genuine offer aur transparent proof dekh kar aate hain.
                  </p>
                </div>
              </div>
            </div>

            {/* Fake / Panel Members Method */}
            <div className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-emerald-400" />
                <div>
                  <h2 className="font-display text-lg font-bold text-zinc-100">
                    02. Panel / Fake Members Add Kaise Hote Hain (SMM API v2)
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Channel number badhane aur Non-Drop / Refill member packages sell karne ka workflow
                  </p>
                </div>
              </div>

              <div className="divide-y divide-zinc-800/80 text-xs">
                <div className="py-3 space-y-1">
                  <div className="font-semibold text-zinc-100">
                    Step 1: Correct Service ID Pick Karein (Drop vs Non-Drop)
                  </div>
                  <p className="text-zinc-400 leading-relaxed">
                    SMM Panel API me saste <span className="text-zinc-200">No-Refill</span> members (₹15–₹25/1K) kuch din me drop ho sakte hain. Customer ko hamesha <span className="text-emerald-400">30-Day / 90-Day Non-Drop Refill</span> Service ID dein taaki trust bana rahe.
                  </p>
                </div>
                <div className="py-3 space-y-1">
                  <div className="font-semibold text-zinc-100">
                    Step 2: Channel Link &amp; Drip-Feed Setup
                  </div>
                  <p className="text-zinc-400 leading-relaxed">
                    Channel public username (<span className="font-mono text-zinc-200">https://t.me/channel</span>) dalein. Ek saath 10K dalne ki jagah <span className="font-mono text-zinc-200">Drip-Feed (e.g. 500 every 60 min)</span> on karein — channel natural growth jaisa dikhta hai.
                  </p>
                </div>
                <div className="py-3 space-y-1">
                  <div className="font-semibold text-zinc-100">
                    Step 3: Automatic API v2 Order Payload
                  </div>
                  <p className="text-zinc-400 leading-relaxed">
                    Admin Console ke <span className="text-emerald-400">SMM API v2</span> tab me apni provider URL &amp; API Key connect karne par har order <span className="font-mono text-zinc-200">action=add&amp;service=ID&amp;quantity=1000</span> se auto fulfill hota hai.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Profit Calculator + Live SMM API v2 Tester */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-emerald-400" />
                <h3 className="font-display text-base font-bold text-zinc-100">
                  Member Reselling Margin Calculator
                </h3>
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
                    className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Panel Cost / 1K (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={calcBuyRate}
                    onChange={(e) => setCalcBuyRate(Math.max(1, Number(e.target.value)))}
                    className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Your Sell / 1K (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={calcSellRate}
                    onChange={(e) => setCalcSellRate(Math.max(1, Number(e.target.value)))}
                    className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-zinc-800/80">
                <div className="bg-[#060608] border border-zinc-800 rounded-xl p-3">
                  <div className="text-[11px] text-zinc-500">Your Cost</div>
                  <div className="font-display text-lg font-bold text-zinc-200 tabular-nums">
                    ₹{costInr}
                  </div>
                </div>
                <div className="bg-[#060608] border border-zinc-800 rounded-xl p-3">
                  <div className="text-[11px] text-zinc-500">Client Pays</div>
                  <div className="font-display text-lg font-bold text-zinc-100 tabular-nums">
                    ₹{revenueInr}
                  </div>
                </div>
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3">
                  <div className="text-[11px] text-emerald-300">Net Profit ({marginPct}%)</div>
                  <div className="font-display text-lg font-bold text-emerald-400 tabular-nums">
                    ₹{profitInr}
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-display text-base font-bold text-zinc-100">
                    Live SMM Panel API v2 Tester
                  </h3>
                </div>
                <span className="text-xs text-zinc-500">Server Proxy · No CORS Error</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="url"
                  value={smmUrlInput}
                  onChange={(e) => setSmmUrlInput(e.target.value)}
                  placeholder="https://panel-domain.com/api/v2"
                  className="bg-[#060608] border border-zinc-800 rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-100"
                />
                <input
                  type="password"
                  value={smmKeyInput}
                  onChange={(e) => setSmmKeyInput(e.target.value)}
                  placeholder="Paste SMM API v2 Key"
                  className="bg-[#060608] border border-zinc-800 rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-100"
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={smmLoading}
                  onClick={() => handleCheckSmmLive('balance')}
                  className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold text-xs py-2 px-4 rounded-xl"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Check SMM Balance</span>
                </button>
                <button
                  type="button"
                  disabled={smmLoading}
                  onClick={() => handleCheckSmmLive('services')}
                  className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 border border-zinc-700 text-zinc-100 font-medium text-xs py-2 px-4 rounded-xl"
                >
                  <Layers className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Fetch Live Services</span>
                </button>
              </div>

              {smmCheckOutput && (
                <pre className="bg-[#060608] border border-zinc-800 rounded-xl p-3.5 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-44">
                  {smmCheckOutput}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TG ACCOUNT PANEL USAGE GUIDE */}
      {subTab === 'tg_panel' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              {
                title: '01. TData vs Session JSON Login',
                icon: FolderArchive,
                points: [
                  'TData Folder: Windows/Mac par Telegram.exe portable folder ke andar tdata folder paste karke seedha open karein — bina OTP ke instant login hota hai.',
                  'Session + JSON: Python scripts (Telethon / Pyrogram) aur multi-account automation panels me api_id + api_hash ke saath directly mount hota hai.',
                ],
              },
              {
                title: '02. Account Buy Karte Hi 2FA & Security',
                icon: ShieldCheck,
                points: [
                  'Settings -> Privacy & Security -> Active Sessions check karein aur agar koi purana device ho to terminate karein.',
                  '2FA Password (e.g. XERA99) तुरंत apni personal password se update karein taaki account sirf aapke control me rahe.',
                ],
              },
              {
                title: '03. Anti-Ban Warmup & Proxy Rules',
                icon: Lock,
                points: [
                  'Har 2–3 accounts ke liye clean IP / residential proxy use karein; ek hi IP se 20 fresh accounts chalane par spam freeze lag sakta hai.',
                  'Fresh Autoreg (+62/+63) accounts ko kam se kam 24–48 hours rest dene ke baad hi DM ya group member adding me lagayein.',
                ],
              },
              {
                title: '04. Server 1, 2 & 3 + Reseller API Flow',
                icon: Layers,
                points: [
                  'Server 1 se Ready TG Accounts milte hain; Server 2 & 3 se WhatsApp / Instagram / Gmail OTP polling chalti hai.',
                  'Wallet -> Reseller API me apni bx_res_... token generate karke aap apne Telegram Bot ya external panel ko seedhe store se connect kar sakte hain.',
                ],
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-base font-bold text-zinc-100">
                      {card.title}
                    </h3>
                  </div>

                  <div className="space-y-2 pt-1 text-xs text-zinc-300 leading-relaxed">
                    {card.points.map((pt, idx) => (
                      <p key={idx} className="bg-[#060608] border border-zinc-800/80 rounded-xl p-3">
                        {pt}
                      </p>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-sm font-bold text-zinc-100 font-display">
                Ready to test TG Account Inventory or OTP Servers?
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Server 1 (TG Accounts) aur Server 3 (All App OTP) abhi live stock ke saath active hain.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateTab('tg')}
                className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2.5 px-4 rounded-xl whitespace-nowrap"
              >
                Open TG Accounts
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('otp')}
                className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 font-medium text-xs py-2.5 px-4 rounded-xl whitespace-nowrap"
              >
                Open OTP Servers
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SAVED MESSAGES & VAULT AUTO-DELIVERY */}
      {subTab === 'vault' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <Send className="w-5 h-5 text-emerald-400" />
              <div>
                <h2 className="font-display text-lg font-bold text-zinc-100">
                  Saved Messages &rarr; Buyer Auto-Delivery
                </h2>
                <p className="text-xs text-zinc-400">
                  Buy karte hi buyer ke Telegram account par automatic saari files &amp; credentials bhejne ke 2 working tareeke:
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setWizMode('bot_vault')}
                className={`text-left p-3.5 rounded-xl border transition-colors ${
                  wizMode === 'bot_vault'
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : 'bg-[#060608] border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="text-xs font-bold text-zinc-100">
                  Mode A: Private Vault Bot (Zero Ban)
                </div>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Saved Messages ke files 1 Private Channel me rakhein; website real Bot API se auto-copy bhejegi.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setWizMode('saved_messages_userbot')}
                className={`text-left p-3.5 rounded-xl border transition-colors ${
                  wizMode === 'saved_messages_userbot'
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : 'bg-[#060608] border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="text-xs font-bold text-zinc-100">
                  Mode B: Personal Saved Msg Userbot
                </div>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Seedha aapke personal Telegram account ke &ldquo;Saved Messages&rdquo; se Telethon script forward karegi.
                </p>
              </button>
            </div>

            <div className="space-y-3 pt-2 border-t border-zinc-800/80">
              <div className="text-xs font-semibold text-zinc-200">
                Live Test Auto-Delivery (Real Telegram Dispatch)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={testBuyerId}
                  onChange={(e) => setTestBuyerId(e.target.value)}
                  placeholder="Buyer Numeric Chat ID (e.g. 612345678)"
                  className="bg-[#060608] border border-zinc-800 rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-100"
                />
                <input
                  type="text"
                  value={testMsgIds}
                  onChange={(e) => setTestMsgIds(e.target.value)}
                  placeholder="Message IDs (e.g. 2,3)"
                  className="bg-[#060608] border border-zinc-800 rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-100"
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleSaveWizard}
                  className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs font-medium py-2 px-4 rounded-xl"
                >
                  Save Vault Settings
                </button>
                <button
                  type="button"
                  disabled={testLoading}
                  onClick={handleTestVaultDispatch}
                  className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold text-xs py-2 px-4 rounded-xl"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{testLoading ? 'Dispatching...' : 'Test Auto-Deliver Now'}</span>
                </button>
              </div>

              {testOutput && (
                <pre className="bg-[#060608] border border-zinc-800 rounded-xl p-3 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-40">
                  {testOutput}
                </pre>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-zinc-100">
                  Saved Messages Userbot Script (saved_delivery.py)
                </h3>
                <p className="text-xs text-zinc-400">
                  Termux ya VPS par chalayen — website se har new order par aapke Saved Messages (&ldquo;me&rdquo;) se auto-forward karega.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => copyText('py', savedMessagesPythonScript)}
                  className="inline-flex items-center gap-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs px-3 py-1.5 rounded-lg"
                >
                  {copiedKey === 'py' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  <span>{copiedKey === 'py' ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadFile('saved_delivery.py', savedMessagesPythonScript)}
                  className="inline-flex items-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs px-3 py-1.5 rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>.py</span>
                </button>
              </div>
            </div>

            <pre className="bg-[#060608] border border-zinc-800 rounded-xl p-4 text-[11px] font-mono text-zinc-300 overflow-x-auto max-h-[340px] leading-relaxed">
              {savedMessagesPythonScript}
            </pre>
          </div>
        </div>
      )}

      {/* TAB 5: SELLING PFP & SOURCE PACKAGES QUICK ACCESS */}
      {subTab === 'pfp_link' && (
        <div className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-zinc-100">
                Ready Source Packages &amp; Selling PFP Rates
              </h2>
              <p className="text-xs text-zinc-400">
                Aapke set kiye hue exact rates — full PFP generator aur instant order ke liye Studio kholen.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenPfpStudio}
              className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2.5 px-4 rounded-xl whitespace-nowrap shrink-0"
            >
              <span>Download HD Selling PFP</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {sourcePackages.map((pkg) => (
              <div
                key={pkg.id}
                className="bg-[#060608] border border-zinc-800 rounded-xl p-4 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="text-xs text-emerald-400 font-medium">{pkg.deliverySpeed}</div>
                  <div className="font-display text-sm font-bold text-zinc-100 mt-1">
                    {pkg.name}
                  </div>
                  <div className="text-xs text-zinc-400 mt-1">{pkg.unitLabel}</div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80">
                  <span className="font-display text-lg font-bold text-emerald-400 tabular-nums">
                    ₹{pkg.priceInr}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenPfpStudio}
                    className="text-xs font-medium text-zinc-200 hover:text-emerald-400"
                  >
                    Order / View &rarr;
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
