import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  IndianRupee,
  Package,
  Gift,
  MessageSquare,
  Globe,
  SlidersHorizontal,
  Check,
  X,
  Plus,
  Trash2,
  Download,
  LogOut,
  Send,
  Users,
  Server,
  KeyRound,
  Ban,
} from 'lucide-react';
import {
  OtpProviderConfig,
  RedeemCode,
  ResellerApiSettings,
  SmmApiProviderConfig,
  SmmPackage,
  StoreConfig,
  StoreOrder,
  StoreUser,
  SupportTicket,
  TgAccountProduct,
  WalletDeposit,
} from '../../types/store';

type AdminSubTab =
  | 'overview'
  | 'users'
  | 'deposits'
  | 'servers'
  | 'stock'
  | 'smm_api'
  | 'redeem'
  | 'reseller'
  | 'tickets'
  | 'settings';

interface AdminConsoleViewProps {
  config: StoreConfig;
  users: StoreUser[];
  deposits: WalletDeposit[];
  orders: StoreOrder[];
  tgCatalog: TgAccountProduct[];
  smmCatalog: SmmPackage[];
  redeemCodes: RedeemCode[];
  tickets: SupportTicket[];
  smmApi: SmmApiProviderConfig;
  otpProvider: OtpProviderConfig;
  resellerSettings: ResellerApiSettings;
  onSaveConfig: (updated: StoreConfig) => void;
  onAdjustUserBalance: (userId: string, deltaInr: number) => void;
  onToggleUserFreeze: (userId: string) => void;
  onApproveDeposit: (depId: string) => void;
  onRejectDeposit: (depId: string) => void;
  onSaveOtpProvider: (cfg: OtpProviderConfig) => void;
  onUpdateTgStock: (id: string, stock: number, priceInr: number) => void;
  onAddTgProduct: (item: TgAccountProduct) => void;
  onAddSmmPackage: (pkg: SmmPackage) => void;
  onDeleteSmmPackage: (id: string) => void;
  onSaveSmmApi: (cfg: SmmApiProviderConfig) => void;
  onCreateRedeemCode: (code: string, amountInr: number, usesLeft: number) => void;
  onDeleteRedeemCode: (id: string) => void;
  onSaveResellerSettings: (cfg: ResellerApiSettings) => void;
  onAdminReplyTicket: (ticketId: string, text: string) => void;
  onResolveTicket: (ticketId: string) => void;
  onExportBackup: () => void;
  onExitAdmin: () => void;
}

export const AdminConsoleView: React.FC<AdminConsoleViewProps> = ({
  config,
  users,
  deposits,
  orders,
  tgCatalog,
  smmCatalog,
  redeemCodes,
  tickets,
  smmApi,
  otpProvider,
  resellerSettings,
  onSaveConfig,
  onAdjustUserBalance,
  onToggleUserFreeze,
  onApproveDeposit,
  onRejectDeposit,
  onSaveOtpProvider,
  onUpdateTgStock,
  onAddTgProduct,
  onAddSmmPackage,
  onDeleteSmmPackage,
  onSaveSmmApi,
  onCreateRedeemCode,
  onDeleteRedeemCode,
  onSaveResellerSettings,
  onAdminReplyTicket,
  onResolveTicket,
  onExportBackup,
  onExitAdmin,
}) => {
  const [authed, setAuthed] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [tab, setTab] = useState<AdminSubTab>('overview');

  const [newCode, setNewCode] = useState('');
  const [newCodeAmt, setNewCodeAmt] = useState(50);
  const [newCodeUses, setNewCodeUses] = useState(20);

  const [newTgTitle, setNewTgTitle] = useState('');
  const [newTgCountry, setNewTgCountry] = useState('India');
  const [newTgDial, setNewTgDial] = useState('+91');
  const [newTgPrice, setNewTgPrice] = useState(25);
  const [newTgStock, setNewTgStock] = useState(100);

  const [newSmmName, setNewSmmName] = useState('');
  const [newSmmCat, setNewSmmCat] = useState<SmmPackage['category']>('SMM Growth');
  const [newSmmUnit, setNewSmmUnit] = useState('1,000 Units');
  const [newSmmPrice, setNewSmmPrice] = useState(75);

  const [smmForm, setSmmForm] = useState<SmmApiProviderConfig>(smmApi);
  const [otpForm, setOtpForm] = useState<OtpProviderConfig>(otpProvider);
  const [resellerForm, setResellerForm] = useState<ResellerApiSettings>(resellerSettings);
  const [cfgForm, setCfgForm] = useState<StoreConfig>(config);
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});

  if (!authed) {
    return (
      <div className="max-w-md mx-auto my-10 bg-[#0D0E12] border border-zinc-800 rounded-2xl p-8">
        <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-5">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="font-display text-xl font-bold text-zinc-100 text-center">
          Admin Console Access
        </h1>
        <p className="text-xs text-zinc-400 text-center mt-1.5">
          Manage users, UPI deposits, BharatPe/FamPay IMAP, Servers 1–3 OTP API, SMM API v2, redeem codes, and reseller keys.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (pinInput.trim() === config.adminPassword) {
              setAuthed(true);
              setPinError('');
            } else {
              setPinError('Incorrect admin password. Default is admin123.');
            }
          }}
          className="mt-6 space-y-4"
        >
          <div className="relative">
            <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Enter Admin Password"
              className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-100 focus:outline-none"
              required
            />
          </div>

          {pinError && <div className="text-xs text-red-400">{pinError}</div>}

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onExitAdmin}
              className="flex-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-sm font-medium py-2.5 rounded-xl transition-colors"
            >
              Back to Store
            </button>
            <button
              type="submit"
              className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-sm font-semibold py-2.5 rounded-xl transition-colors"
            >
              Unlock Console
            </button>
          </div>
          <div className="text-[11px] text-zinc-500 text-center">
            Default password: <code className="font-mono text-zinc-300">admin123</code>
          </div>
        </form>
      </div>
    );
  }

  const pendingDeposits = deposits.filter((d) => d.status === 'pending').length;
  const totalRevenue = orders.reduce((sum, o) => sum + o.amountInr, 0);

  const navItems: { id: AdminSubTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'users', label: `Users (${users.length})` },
    { id: 'deposits', label: `Deposits & UPI (${deposits.length})` },
    { id: 'servers', label: 'Servers & OTP API' },
    { id: 'stock', label: 'Stock & Digital' },
    { id: 'smm_api', label: 'SMM API v2' },
    { id: 'redeem', label: 'Redeem Codes' },
    { id: 'reseller', label: 'Reseller API' },
    { id: 'tickets', label: `Tickets (${tickets.length})` },
    { id: 'settings', label: 'Settings & Backup' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div>
          <div className="text-xs font-medium text-emerald-400">
            Owner Management Console
          </div>
          <h1 className="font-display text-2xl font-bold text-zinc-100 mt-0.5">
            {config.storeName} · Full Admin Panel
          </h1>
        </div>

        <button
          type="button"
          onClick={onExitAdmin}
          className="inline-flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-medium py-2 px-4 rounded-xl whitespace-nowrap shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Return to Storefront</span>
        </button>
      </div>

      <div className="flex items-center gap-1.5 p-1.5 bg-[#0D0E12] border border-zinc-800 rounded-xl overflow-x-auto">
        {navItems.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => setTab(n.id)}
            className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              tab === n.id
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {n.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-5">
            <div className="text-xs text-zinc-400">Total Revenue</div>
            <div className="font-display text-2xl font-bold text-emerald-400 tabular-nums mt-1">
              ₹{totalRevenue.toLocaleString()}
            </div>
          </div>
          <div className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-5">
            <div className="text-xs text-zinc-400">Registered Users</div>
            <div className="font-display text-2xl font-bold text-zinc-100 tabular-nums mt-1">
              {users.length}
            </div>
          </div>
          <div className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-5">
            <div className="text-xs text-zinc-400">Pending UTR Approvals</div>
            <div className="font-display text-2xl font-bold text-amber-400 tabular-nums mt-1">
              {pendingDeposits}
            </div>
          </div>
          <div className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-5">
            <div className="text-xs text-zinc-400">TG Account Stock</div>
            <div className="font-display text-2xl font-bold text-zinc-100 tabular-nums mt-1">
              {tgCatalog.reduce((s, i) => s + i.stock, 0).toLocaleString()}
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-400" />
            <h2 className="font-display text-base font-bold text-zinc-100">
              Users &amp; Wallet Controls
            </h2>
          </div>

          <div className="divide-y divide-zinc-800/80">
            {users.map((u) => (
              <div
                key={u.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-zinc-100">
                    {u.name}{' '}
                    {u.frozen && (
                      <span className="text-red-400 font-normal ml-1">(Frozen)</span>
                    )}
                  </div>
                  <div className="text-zinc-400 font-mono mt-0.5">
                    {u.email} · Balance: ₹{u.balanceInr}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAdjustUserBalance(u.id, 100)}
                    className="bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 px-3 py-1.5 rounded-lg font-mono"
                  >
                    +₹100
                  </button>
                  <button
                    type="button"
                    onClick={() => onAdjustUserBalance(u.id, -50)}
                    className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-1.5 rounded-lg font-mono"
                  >
                    -₹50
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleUserFreeze(u.id)}
                    className="inline-flex items-center gap-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 px-3 py-1.5 rounded-lg"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>{u.frozen ? 'Unfreeze' : 'Freeze Wallet'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'deposits' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-[#0D0E12] border border-zinc-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-emerald-400" />
              <h2 className="font-display text-base font-bold text-zinc-100">
                UTR Deposit Queue
              </h2>
            </div>

            {deposits.length === 0 ? (
              <div className="py-8 text-center text-xs text-zinc-500">
                No UTR deposits submitted yet.
              </div>
            ) : (
              <div className="divide-y divide-zinc-800/80">
                {deposits.map((dep) => (
                  <div
                    key={dep.id}
                    className="py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-mono text-zinc-100 font-semibold">
                        ₹{dep.amountInr} · UTR {dep.utr}
                      </div>
                      <div className="text-zinc-400 mt-0.5">
                        {dep.userEmail} · {dep.createdAt}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {dep.status === 'pending' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onApproveDeposit(dep.id)}
                            className="inline-flex items-center gap-1 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 px-2.5 py-1.5 rounded-lg"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRejectDeposit(dep.id)}
                            className="inline-flex items-center gap-1 bg-red-500/15 hover:bg-red-500/25 text-red-400 px-2.5 py-1.5 rounded-lg"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </>
                      ) : (
                        <span
                          className={`font-medium capitalize ${
                            dep.status === 'credited' ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {dep.status}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-[#0D0E12] border border-zinc-800 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-zinc-100">
              BharatPe &amp; FamPay IMAP Auto-Verify
            </h2>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Active UPI ID</label>
              <input
                type="text"
                value={cfgForm.upiId}
                onChange={(e) => setCfgForm({ ...cfgForm, upiId: e.target.value })}
                className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                FamPay Gmail IMAP (Optional)
              </label>
              <input
                type="email"
                value={cfgForm.fampayImapEmail}
                onChange={(e) =>
                  setCfgForm({ ...cfgForm, fampayImapEmail: e.target.value })
                }
                placeholder="alerts@gmail.com"
                className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                BharatPe Merchant ID (Optional)
              </label>
              <input
                type="text"
                value={cfgForm.bharatPeMerchantId}
                onChange={(e) =>
                  setCfgForm({ ...cfgForm, bharatPeMerchantId: e.target.value })
                }
                placeholder="BP-MERCHANT-ID"
                className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
              />
            </div>
            <label className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={cfgForm.autoApproveDeposits}
                onChange={(e) =>
                  setCfgForm({ ...cfgForm, autoApproveDeposits: e.target.checked })
                }
                className="accent-emerald-500"
              />
              <span>Auto-approve UTR deposits immediately</span>
            </label>
            <button
              type="button"
              onClick={() => onSaveConfig(cfgForm)}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2.5 rounded-xl"
            >
              Save Payment Settings
            </button>
          </div>
        </div>
      )}

      {tab === 'servers' && (
        <div className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-6 max-w-2xl space-y-4">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-emerald-400" />
            <h2 className="font-display text-base font-bold text-zinc-100">
              Servers 1–3 &amp; External OTP Provider API
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { key: 'server1Enabled' as const, label: 'Server 1 · TG Accounts' },
              { key: 'server2Enabled' as const, label: 'Server 2 · WhatsApp OTP' },
              { key: 'server3Enabled' as const, label: 'Server 3 · All App OTP' },
            ].map((srv) => (
              <label
                key={srv.key}
                className="flex items-center gap-2 bg-[#060608] border border-zinc-800 rounded-xl p-3 text-xs text-zinc-200 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={otpForm[srv.key]}
                  onChange={(e) =>
                    setOtpForm({ ...otpForm, [srv.key]: e.target.checked })
                  }
                  className="accent-emerald-500"
                />
                <span>{srv.label}</span>
              </label>
            ))}
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">OTP Provider Name</label>
            <input
              type="text"
              value={otpForm.providerName}
              onChange={(e) =>
                setOtpForm({ ...otpForm, providerName: e.target.value })
              }
              className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-zinc-100"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">OTP Provider API URL</label>
            <input
              type="url"
              value={otpForm.apiUrl}
              onChange={(e) => setOtpForm({ ...otpForm, apiUrl: e.target.value })}
              className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3.5 py-2 text-sm font-mono text-zinc-100"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">OTP Provider API Key</label>
            <input
              type="password"
              value={otpForm.apiKey}
              onChange={(e) => setOtpForm({ ...otpForm, apiKey: e.target.value })}
              placeholder="Paste your 5sim / SMS-Activate / Grizzly API key"
              className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3.5 py-2 text-sm font-mono text-zinc-100"
            />
          </div>

          <button
            type="button"
            onClick={() => onSaveOtpProvider(otpForm)}
            className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2.5 px-5 rounded-xl"
          >
            Save Server &amp; OTP API Config
          </button>
        </div>
      )}

      {tab === 'stock' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTgTitle.trim()) return;
              onAddTgProduct({
                id: `tg-${Date.now()}`,
                title: newTgTitle.trim(),
                country: newTgCountry.trim(),
                countryCode: newTgDial.trim(),
                tier: 'aged',
                ageLabel: 'Fresh Batch',
                priceInr: newTgPrice,
                stock: newTgStock,
                deliveryFormat: 'TData + Session JSON',
                twoFaEnabled: true,
              });
              setNewTgTitle('');
            }}
            className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-6 gap-3"
          >
            <div className="md:col-span-2">
              <label className="block text-xs text-zinc-400 mb-1">TG Account Batch</label>
              <input
                type="text"
                value={newTgTitle}
                onChange={(e) => setNewTgTitle(e.target.value)}
                placeholder="e.g. India +91 Bulk Batch"
                className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Country</label>
              <input
                type="text"
                value={newTgCountry}
                onChange={(e) => setNewTgCountry(e.target.value)}
                className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Code</label>
              <input
                type="text"
                value={newTgDial}
                onChange={(e) => setNewTgDial(e.target.value)}
                className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Price (₹) / Stock</label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  value={newTgPrice}
                  onChange={(e) => setNewTgPrice(Number(e.target.value))}
                  className="w-1/2 bg-[#060608] border border-zinc-800 rounded-xl px-2 py-2 text-xs font-mono text-zinc-100"
                />
                <input
                  type="number"
                  value={newTgStock}
                  onChange={(e) => setNewTgStock(Number(e.target.value))}
                  className="w-1/2 bg-[#060608] border border-zinc-800 rounded-xl px-2 py-2 text-xs font-mono text-zinc-100"
                />
              </div>
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2 px-3 rounded-xl"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add TG Batch</span>
              </button>
            </div>
          </form>

          <div className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-emerald-400" />
              <h2 className="font-display text-base font-bold text-zinc-100">
                Active TG Stock &amp; Pricing
              </h2>
            </div>
            <div className="divide-y divide-zinc-800/80">
              {tgCatalog.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-zinc-100">{item.title}</div>
                    <div className="text-zinc-500">
                      {item.country} ({item.countryCode}) · {item.tier}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTgStock(item.id, item.stock + 25, item.priceInr)
                      }
                      className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-2.5 py-1 rounded-lg font-mono"
                    >
                      +25 Stock ({item.stock})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTgStock(item.id, item.stock, item.priceInr + 5)
                      }
                      className="bg-zinc-800 hover:bg-zinc-700 text-emerald-400 px-2.5 py-1 rounded-lg font-mono"
                    >
                      ₹{item.priceInr} (+₹5)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newSmmName.trim()) return;
              onAddSmmPackage({
                id: `smm-${Date.now()}`,
                name: newSmmName.trim(),
                category: newSmmCat,
                unitLabel: newSmmUnit.trim(),
                priceInr: newSmmPrice,
                deliverySpeed: 'Instant Delivery',
                inputPlaceholder: 'Enter target link or @username',
              });
              setNewSmmName('');
            }}
            className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-5 gap-3"
          >
            <input
              type="text"
              value={newSmmName}
              onChange={(e) => setNewSmmName(e.target.value)}
              placeholder="New Digital / SMM Service"
              className="md:col-span-2 bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
              required
            />
            <select
              value={newSmmCat}
              onChange={(e) =>
                setNewSmmCat(e.target.value as SmmPackage['category'])
              }
              className="bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
            >
              <option value="Telegram Stars">Telegram Stars</option>
              <option value="SMM Growth">SMM Growth</option>
              <option value="Digital Tools">Digital Tools</option>
              <option value="Source & Panels">Source &amp; Panels</option>
            </select>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newSmmUnit}
                onChange={(e) => setNewSmmUnit(e.target.value)}
                className="w-2/3 bg-[#060608] border border-zinc-800 rounded-xl px-2 py-2 text-xs text-zinc-100"
              />
              <input
                type="number"
                value={newSmmPrice}
                onChange={(e) => setNewSmmPrice(Number(e.target.value))}
                className="w-1/3 bg-[#060608] border border-zinc-800 rounded-xl px-2 py-2 text-xs font-mono text-zinc-100"
              />
            </div>
            <button
              type="submit"
              className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2 px-3 rounded-xl"
            >
              Add SMM / Digital
            </button>
          </form>

          <div className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-6 space-y-2">
            <div className="text-xs font-semibold text-zinc-300 mb-2">
              Current Digital &amp; SMM Catalog ({smmCatalog.length})
            </div>
            <div className="divide-y divide-zinc-800/80">
              {smmCatalog.map((pkg) => (
                <div key={pkg.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-medium text-zinc-100">{pkg.name}</span>
                    <span className="text-zinc-500 ml-2">
                      · {pkg.category} · ₹{pkg.priceInr}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSmmPackage(pkg.id)}
                    className="text-red-400 hover:bg-red-500/10 p-1.5 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'smm_api' && (
        <div className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-6 max-w-xl space-y-4">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-emerald-400" />
            <h2 className="font-display text-base font-bold text-zinc-100">
              External SMM Panel API v2 Setup
            </h2>
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Provider Name</label>
            <input
              type="text"
              value={smmForm.providerName}
              onChange={(e) =>
                setSmmForm({ ...smmForm, providerName: e.target.value })
              }
              className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-zinc-100"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">SMM API v2 URL</label>
            <input
              type="url"
              value={smmForm.apiUrl}
              onChange={(e) => setSmmForm({ ...smmForm, apiUrl: e.target.value })}
              className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3.5 py-2 text-sm font-mono text-zinc-100"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">SMM API Key</label>
            <input
              type="password"
              value={smmForm.apiKey}
              onChange={(e) => setSmmForm({ ...smmForm, apiKey: e.target.value })}
              placeholder="Paste your SMM panel API key"
              className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3.5 py-2 text-sm font-mono text-zinc-100"
            />
          </div>
          <button
            type="button"
            onClick={() => onSaveSmmApi({ ...smmForm, connected: true })}
            className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2.5 px-5 rounded-xl"
          >
            Save &amp; Connect SMM API
          </button>
        </div>
      )}

      {tab === 'redeem' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newCode.trim()) return;
              onCreateRedeemCode(newCode.trim().toUpperCase(), newCodeAmt, newCodeUses);
              setNewCode('');
            }}
            className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-4 gap-3"
          >
            <input
              type="text"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder="CODE (e.g. BONUS100)"
              className="bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono uppercase text-zinc-100"
              required
            />
            <input
              type="number"
              min={1}
              value={newCodeAmt}
              onChange={(e) => setNewCodeAmt(Number(e.target.value))}
              placeholder="Amount ₹"
              className="bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
            />
            <input
              type="number"
              min={1}
              value={newCodeUses}
              onChange={(e) => setNewCodeUses(Number(e.target.value))}
              placeholder="Max Uses"
              className="bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
            />
            <button
              type="submit"
              className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2 px-4 rounded-xl"
            >
              Create Gift Code
            </button>
          </form>

          <div className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4 text-emerald-400" />
              <h2 className="font-display text-base font-bold text-zinc-100">
                Active Redeem Codes
              </h2>
            </div>
            <div className="divide-y divide-zinc-800/80">
              {redeemCodes.map((rc) => (
                <div key={rc.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-mono font-bold text-emerald-400">{rc.code}</span>
                    <span className="text-zinc-400 ml-3">
                      ₹{rc.amountInr} · {rc.usesLeft} uses remaining
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteRedeemCode(rc.id)}
                    className="text-red-400 hover:bg-red-500/10 p-1.5 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'reseller' && (
        <div className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-6 max-w-xl space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-emerald-400" />
            <h2 className="font-display text-base font-bold text-zinc-100">
              Reseller API Rates &amp; Configuration
            </h2>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={resellerForm.enabled}
              onChange={(e) =>
                setResellerForm({ ...resellerForm, enabled: e.target.checked })
              }
              className="accent-emerald-500"
            />
            <span>Allow users to generate Reseller API Keys</span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Default Reseller Discount (%)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={resellerForm.defaultDiscountPct}
                onChange={(e) =>
                  setResellerForm({
                    ...resellerForm,
                    defaultDiscountPct: Number(e.target.value),
                  })
                }
                className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-sm font-mono text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Key Activation Fee (₹)
              </label>
              <input
                type="number"
                min={0}
                value={resellerForm.keyFeeInr}
                onChange={(e) =>
                  setResellerForm({
                    ...resellerForm,
                    keyFeeInr: Number(e.target.value),
                  })
                }
                className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-sm font-mono text-zinc-100"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSaveResellerSettings(resellerForm)}
            className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2.5 px-5 rounded-xl"
          >
            Save Reseller API Settings
          </button>
        </div>
      )}

      {tab === 'tickets' && (
        <div className="space-y-4">
          {tickets.map((tkt) => (
            <div
              key={tkt.id}
              className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-emerald-400" />
                  <span className="font-semibold text-zinc-100">{tkt.subject}</span>
                  <span className="text-zinc-500">({tkt.userEmail})</span>
                </div>
                <button
                  type="button"
                  onClick={() => onResolveTicket(tkt.id)}
                  className="text-emerald-400 hover:underline font-medium"
                >
                  {tkt.status === 'resolved' ? 'Resolved' : 'Mark Resolved'}
                </button>
              </div>
              <div className="space-y-1.5 text-xs">
                {tkt.messages.map((m, i) => (
                  <div key={i} className="bg-[#060608] border border-zinc-800/80 rounded-lg px-3 py-2 text-zinc-300">
                    <span className="text-zinc-500 mr-2">[{m.sender}]</span>
                    {m.text}
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={ticketReplies[tkt.id] || ''}
                  onChange={(e) =>
                    setTicketReplies((prev) => ({ ...prev, [tkt.id]: e.target.value }))
                  }
                  placeholder="Reply as Admin..."
                  className="flex-1 bg-[#060608] border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-zinc-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    const msg = (ticketReplies[tkt.id] || '').trim();
                    if (!msg) return;
                    onAdminReplyTicket(tkt.id, msg);
                    setTicketReplies((prev) => ({ ...prev, [tkt.id]: '' }));
                  }}
                  className="inline-flex items-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs px-3.5 py-1.5 rounded-xl"
                >
                  <Send className="w-3 h-3" />
                  <span>Reply</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'settings' && (
        <div className="bg-[#0D0E12] border border-zinc-800 rounded-2xl p-6 max-w-2xl space-y-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
            <h2 className="font-display text-base font-bold text-zinc-100">
              Store Settings, Broadcast &amp; Backup
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Store Name</label>
              <input
                type="text"
                value={cfgForm.storeName}
                onChange={(e) => setCfgForm({ ...cfgForm, storeName: e.target.value })}
                className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Min Deposit (₹)</label>
              <input
                type="number"
                min={1}
                value={cfgForm.minDepositInr}
                onChange={(e) =>
                  setCfgForm({ ...cfgForm, minDepositInr: Math.max(1, Number(e.target.value)) })
                }
                className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-sm font-mono text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Admin Password</label>
              <input
                type="text"
                value={cfgForm.adminPassword}
                onChange={(e) =>
                  setCfgForm({ ...cfgForm, adminPassword: e.target.value })
                }
                className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-sm font-mono text-zinc-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              Storewide Broadcast Announcement (Optional)
            </label>
            <input
              type="text"
              value={cfgForm.broadcastBanner}
              onChange={(e) =>
                setCfgForm({ ...cfgForm, broadcastBanner: e.target.value })
              }
              placeholder="e.g. Fresh +91 Pushing TG Stock Added!"
              className="w-full bg-[#060608] border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={cfgForm.maintenanceMode}
              onChange={(e) =>
                setCfgForm({ ...cfgForm, maintenanceMode: e.target.checked })
              }
              className="accent-emerald-500"
            />
            <span>Enable Store Maintenance Banner</span>
          </label>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onSaveConfig(cfgForm)}
              className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2.5 px-5 rounded-xl"
            >
              Save Store Settings
            </button>
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium py-2.5 px-4 rounded-xl"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download JSON Backup</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
