import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import {
  Wallet,
  Copy,
  Check,
  QrCode,
  ArrowDownLeft,
  History,
  CheckCircle2,
  Clock,
  LogOut,
  RefreshCw,
  Gift,
  KeyRound,
  MessageSquare,
  Send,
  RotateCw,
  ExternalLink,
} from 'lucide-react';
import {
  StoreConfig,
  StoreOrder,
  StoreUser,
  SupportTicket,
  WalletDeposit,
} from '../../types/store';

type WalletSubTab = 'deposit' | 'orders' | 'redeem' | 'reseller' | 'tickets';

interface WalletOrdersViewProps {
  user: StoreUser;
  config: StoreConfig;
  orders: StoreOrder[];
  deposits: WalletDeposit[];
  tickets: SupportTicket[];
  onSubmitUtr: (amountInr: number, utr: string) => void;
  onSimulateOtpArrival: (orderId: string) => void;
  onRedeemCode: (code: string) => void;
  onGenerateResellerKey: () => void;
  onCreateTicket: (subject: string, message: string) => void;
  onReplyTicket: (ticketId: string, text: string) => void;
  onUpdateTelegramId: (telegramId: string) => void;
  onSignOut: () => void;
}

export const WalletOrdersView: React.FC<WalletOrdersViewProps> = ({
  user,
  config,
  orders,
  deposits,
  tickets,
  onSubmitUtr,
  onSimulateOtpArrival,
  onRedeemCode,
  onGenerateResellerKey,
  onCreateTicket,
  onReplyTicket,
  onUpdateTelegramId,
  onSignOut,
}) => {
  const [subTab, setSubTab] = useState<WalletSubTab>('deposit');
  const [amount, setAmount] = useState<number>(100);
  const [utr, setUtr] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [redeemInput, setRedeemInput] = useState('');
  const [tgIdInput, setTgIdInput] = useState(user.telegramId || '');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    const validAmount = Math.max(config.minDepositInr, amount || config.minDepositInr);
    const upiUri = `upi://pay?pa=${encodeURIComponent(config.upiId)}&pn=${encodeURIComponent(
      config.storeName
    )}&am=${validAmount}&cu=INR`;

    QRCode.toDataURL(upiUri, {
      width: 200,
      margin: 2,
      color: { dark: '#09090B', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [amount, config.upiId, config.storeName, config.minDepositInr]);

  const handleCopy = (id: string, val: string) => {
    navigator.clipboard?.writeText(val);
    setCopiedId(id);
    setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1600);
  };

  const handleDepositSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUtr = utr.trim();
    if (cleanUtr.length < 8 || amount < config.minDepositInr) return;
    onSubmitUtr(amount, cleanUtr);
    setUtr('');
  };

  const handleRedeemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!redeemInput.trim()) return;
    onRedeemCode(redeemInput.trim().toUpperCase());
    setRedeemInput('');
  };

  const handleTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketMessage.trim()) return;
    onCreateTicket(ticketSubject.trim(), ticketMessage.trim());
    setTicketSubject('');
    setTicketMessage('');
  };

  const subTabs: { id: WalletSubTab; label: string }[] = [
    { id: 'deposit', label: 'UPI Deposit' },
    { id: 'orders', label: `Orders (${orders.length})` },
    { id: 'redeem', label: 'Redeem Code' },
    { id: 'reseller', label: 'Reseller API' },
    { id: 'tickets', label: `Support (${tickets.length})` },
  ];

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="space-y-6">
      {/* Top Wallet Balance & Account Summary */}
      <div className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-zinc-400">
              {user.name} · <span className="font-mono">{user.email}</span>
            </div>
            <div className="font-display text-3xl font-bold text-zinc-100 tabular-nums mt-0.5">
              ₹{user.balanceInr.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-[#060608] border border-zinc-800 rounded-xl px-2.5 py-1.5">
            <Send className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <input
              type="text"
              value={tgIdInput}
              onChange={(e) => setTgIdInput(e.target.value)}
              placeholder="TG Chat ID / @user"
              className="w-36 bg-transparent text-xs font-mono text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onUpdateTelegramId(tgIdInput.trim())}
              className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 px-2 py-1 rounded-lg bg-emerald-500/10 whitespace-nowrap"
            >
              Save TG
            </button>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-medium py-2.5 px-4 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation for all user dashboard panels */}
      <div className="flex items-center gap-1.5 p-1.5 bg-[#0D0E12] border border-zinc-800 rounded-xl overflow-x-auto">
        {subTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              subTab === t.id
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Panel 1: UPI Deposit */}
      {subTab === 'deposit' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleDepositSubmit}
            className="lg:col-span-7 bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ArrowDownLeft className="w-5 h-5 text-emerald-400" />
                <h2 className="font-display text-lg font-bold text-zinc-100">
                  Add Funds via UPI (Min ₹{config.minDepositInr})
                </h2>
              </div>
              <span className="text-xs text-zinc-500">
                {config.autoApproveDeposits ? 'Auto Credit Active' : 'Admin Verification Queue'}
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-2">
                Select or Enter Amount (INR)
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {[100, 250, 500, 1000, 2000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(preset)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                      amount === preset
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                        : 'bg-[#060608] border-zinc-800 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    ₹{preset}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={config.minDepositInr}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm font-mono text-zinc-100 focus:outline-none"
                required
              />
            </div>

            <div className="bg-[#060608] border border-zinc-800 rounded-xl p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] text-zinc-500">Official UPI ID</div>
                <div className="font-mono text-sm text-zinc-100 truncate">{config.upiId}</div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('upi', config.upiId)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {copiedId === 'upi' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'upi' ? 'Copied' : 'Copy UPI'}</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                12-Digit UTR / Reference Number
              </label>
              <input
                type="text"
                value={utr}
                onChange={(e) => setUtr(e.target.value)}
                placeholder="e.g. 432198765432"
                minLength={8}
                className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm font-mono text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm py-3 px-5 rounded-xl transition-colors"
            >
              Submit UTR · ₹{Math.max(config.minDepositInr, amount || 0)}
            </button>

            {deposits.length > 0 && (
              <div className="pt-3 border-t border-zinc-800/80 space-y-2">
                <div className="text-xs font-medium text-zinc-400">Recent Deposits</div>
                {deposits.slice(0, 4).map((dep) => (
                  <div
                    key={dep.id}
                    className="flex items-center justify-between text-xs bg-[#060608] border border-zinc-800/80 rounded-lg px-3 py-2"
                  >
                    <span className="font-mono text-zinc-300">
                      ₹{dep.amountInr} · UTR {dep.utr}
                    </span>
                    <span
                      className={`font-medium capitalize ${
                        dep.status === 'credited'
                          ? 'text-emerald-400'
                          : dep.status === 'rejected'
                          ? 'text-red-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {dep.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </form>

          <div className="lg:col-span-5 bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 flex flex-col items-center justify-center text-center space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400">
              <QrCode className="w-4 h-4 text-emerald-400" />
              <span>Scan via GPay, PhonePe, Paytm, or FamPay</span>
            </div>

            {qrDataUrl ? (
              <div className="bg-white p-3 rounded-xl">
                <img
                  src={qrDataUrl}
                  alt="UPI Payment QR Code"
                  className="w-44 h-44 object-contain"
                />
              </div>
            ) : (
              <div className="w-44 h-44 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-xs text-zinc-500">
                Generating QR...
              </div>
            )}

            <div className="text-xs text-zinc-400">
              Amount locked:{' '}
              <span className="font-mono text-zinc-100 font-semibold">
                ₹{Math.max(config.minDepositInr, amount || 0)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Panel 2: Orders & Active OTPs */}
      {subTab === 'orders' && (
        <section className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <History className="w-5 h-5 text-emerald-400" />
              <h2 className="font-display text-lg font-bold text-zinc-100">
                Orders &amp; Live Activations ({orders.length})
              </h2>
            </div>
          </div>

          {orders.length === 0 ? (
            <div className="py-10 text-center text-sm text-zinc-500">
              No orders yet. Purchase a Telegram account, App OTP, or SMM package to view deliveries here.
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/80">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <span className="text-emerald-400 font-medium">{order.type}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{order.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{order.createdAt}</span>
                    </div>
                    <div className="font-display text-sm sm:text-base font-semibold text-zinc-100">
                      {order.title}
                    </div>
                    <div className="text-xs text-zinc-400">{order.detail}</div>

                    {order.phoneNumber && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <span className="font-mono text-xs text-zinc-200 bg-[#060608] border border-zinc-800 px-2.5 py-1 rounded-lg">
                          Number: {order.phoneNumber}
                        </span>
                        {order.otpCode ? (
                          <span className="font-mono text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-lg">
                            OTP: {order.otpCode}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSimulateOtpArrival(order.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 hover:text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-lg transition-colors"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Poll SMS OTP</span>
                          </button>
                        )}
                      </div>
                    )}

                    {order.credential && (
                      <div className="flex items-center gap-2 pt-1">
                        <code className="font-mono text-xs text-emerald-300 bg-[#060608] border border-zinc-800 px-2.5 py-1 rounded-lg">
                          {order.credential}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopy(order.id, order.credential || '')}
                          className="text-xs text-zinc-400 hover:text-zinc-100"
                        >
                          {copiedId === order.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    )}

                    {(order.telegramNotice || order.telegramClaimUrl) && (
                      <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
                        {order.telegramNotice && (
                          <span className="text-zinc-400">{order.telegramNotice}</span>
                        )}
                        {order.telegramClaimUrl && (
                          <a
                            href={order.telegramClaimUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 font-medium underline underline-offset-2"
                          >
                            <span>Claim in Telegram Bot</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between md:flex-col md:items-end gap-1 shrink-0">
                    <div className="font-mono text-sm font-semibold text-zinc-100 tabular-nums">
                      ₹{order.amountInr}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium ${
                        order.status === 'waiting_otp' ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    >
                      {order.status === 'waiting_otp' ? (
                        <>
                          <Clock className="w-3.5 h-3.5" />
                          <span>Waiting SMS</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Delivered</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Panel 3: Redeem Gift / Promo Code */}
      {subTab === 'redeem' && (
        <section className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 max-w-xl space-y-4">
          <div className="flex items-center gap-2.5">
            <Gift className="w-5 h-5 text-emerald-400" />
            <h2 className="font-display text-lg font-bold text-zinc-100">
              Redeem Gift / Promo Code
            </h2>
          </div>
          <p className="text-xs text-zinc-400">
            Enter a promo code created in Admin Panel to add instant balance to your wallet. Sample codes: <code className="text-emerald-400 font-mono">XERA50</code> or <code className="text-emerald-400 font-mono">VIP100</code>.
          </p>

          <form onSubmit={handleRedeemSubmit} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={redeemInput}
              onChange={(e) => setRedeemInput(e.target.value)}
              placeholder="Enter gift code (e.g. XERA50)"
              className="flex-1 bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm font-mono uppercase text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
              required
            />
            <button
              type="submit"
              className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm px-5 py-2.5 rounded-xl transition-colors whitespace-nowrap"
            >
              Claim Balance
            </button>
          </form>
        </section>
      )}

      {/* Panel 4: Reseller API Key Panel */}
      {subTab === 'reseller' && (
        <section className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <KeyRound className="w-5 h-5 text-emerald-400" />
              <div>
                <h2 className="font-display text-lg font-bold text-zinc-100">
                  Reseller API Access
                </h2>
                <p className="text-xs text-zinc-400">
                  Connect Telegram bots or external panels directly using your reseller token.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onGenerateResellerKey}
              className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2.5 px-4 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{user.resellerApiKey ? 'Rotate API Key' : 'Generate API Key'}</span>
            </button>
          </div>

          {user.resellerApiKey ? (
            <div className="space-y-3">
              <div className="bg-[#060608] border border-zinc-800 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] text-zinc-500">Your Active Reseller Token</div>
                  <div className="font-mono text-sm text-emerald-400 truncate">
                    {user.resellerApiKey}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('rkey', user.resellerApiKey || '')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200 bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0"
                >
                  {copiedId === 'rkey' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'rkey' ? 'Copied' : 'Copy Key'}</span>
                </button>
              </div>

              <div className="bg-[#060608] border border-zinc-800 rounded-xl p-3.5">
                <div className="text-[11px] text-zinc-500 mb-1">Example Request Endpoint</div>
                <code className="font-mono text-xs text-zinc-300 break-all">
                  {`${origin}/api/v1/query?key=${user.resellerApiKey}&type=otp&q=whatsapp`}
                </code>
              </div>
            </div>
          ) : (
            <div className="bg-[#060608] border border-zinc-800 rounded-xl p-5 text-xs text-zinc-400">
              No reseller API key active yet. Click &ldquo;Generate API Key&rdquo; above to issue your token.
            </div>
          )}
        </section>
      )}

      {/* Panel 5: Support Tickets & Chat */}
      {subTab === 'tickets' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleTicketSubmit}
            className="lg:col-span-5 bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2.5">
              <MessageSquare className="w-5 h-5 text-emerald-400" />
              <h2 className="font-display text-lg font-bold text-zinc-100">
                Open Support Ticket
              </h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Subject
              </label>
              <input
                type="text"
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="e.g. UTR deposit or OTP help"
                className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm text-zinc-100 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Message
              </label>
              <textarea
                rows={3}
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
                placeholder="Describe your order ID or query..."
                className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm text-zinc-100 focus:outline-none"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm py-2.5 px-4 rounded-xl transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>Start Support Chat</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {tickets.map((tkt) => (
              <div
                key={tkt.id}
                className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-display text-sm font-bold text-zinc-100">
                    {tkt.subject}{' '}
                    <span className="font-mono text-zinc-500">({tkt.id})</span>
                  </span>
                  <span
                    className={`font-medium capitalize ${
                      tkt.status === 'resolved' ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {tkt.status}
                  </span>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {tkt.messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl px-3.5 py-2 text-xs ${
                        m.sender === 'admin'
                          ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-100'
                          : 'bg-[#060608] border border-zinc-800 text-zinc-200'
                      }`}
                    >
                      <div className="text-[10px] text-zinc-400 mb-0.5">
                        {m.sender === 'admin' ? 'Support Team' : 'You'} · {m.time}
                      </div>
                      <div>{m.text}</div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={replyInputs[tkt.id] || ''}
                    onChange={(e) =>
                      setReplyInputs((prev) => ({ ...prev, [tkt.id]: e.target.value }))
                    }
                    placeholder="Write a reply..."
                    className="flex-1 bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-1.5 text-xs text-zinc-100 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const msg = (replyInputs[tkt.id] || '').trim();
                      if (!msg) return;
                      onReplyTicket(tkt.id, msg);
                      setReplyInputs((prev) => ({ ...prev, [tkt.id]: '' }));
                    }}
                    className="bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-medium px-3.5 py-1.5 rounded-xl transition-colors"
                  >
                    Send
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
