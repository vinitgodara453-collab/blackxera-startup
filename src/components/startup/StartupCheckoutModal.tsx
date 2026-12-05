import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  X,
  Copy,
  Check,
  QrCode,
  Send,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Mail,
  Clock,
  RefreshCw,
  AlertTriangle,
  Download,
} from 'lucide-react';
import { StartupOwnerConfig } from '../../data/startupAppsCatalog';
import { buildCompleteStartupTelegramText } from '../../data/startupPanelsCatalog';
import {
  BUNDLE_CATALOG_ITEM,
  MarketplaceCatalogItem,
  resolveItemPrice,
} from '../../data/startupMarketplaceCatalog';
import { RealAppIcon } from './RealAppIcons';
import { StartupUserSession } from './GmailAuthModal';

export interface StartupOrderReceipt {
  orderId: string;
  buyerName: string;
  buyerGmail: string;
  buyerTelegram: string;
  itemId?: string;
  itemCategory?: 'bundle' | 'bot' | 'panel' | 'website';
  appFocus: string;
  utr: string;
  amountInr: number;
  status: 'verified' | 'pending' | 'revoked';
  verifiedBy?: 'imap' | 'webhook' | 'admin' | 'none';
  verificationNote?: string;
  deliveredDirect: boolean;
  ownerNotified?: boolean;
  claimDeepLink?: string;
  deliveredKitText?: string;
  statusMessage: string;
  createdAt: string;
  timestamp?: number;
}

interface StartupCheckoutModalProps {
  isOpen: boolean;
  ownerConfig: StartupOwnerConfig;
  currentUser: StartupUserSession | null;
  selectedItem?: MarketplaceCatalogItem | null;
  selectedAppName?: string;
  selectedMessageIds?: string;
  onRequestGmailLogin?: () => void;
  onClose: () => void;
  onOrderCompleted: (receipt: StartupOrderReceipt) => void;
  onOrderUpdated?: (receipt: StartupOrderReceipt) => void;
}

export const StartupCheckoutModal: React.FC<StartupCheckoutModalProps> = ({
  isOpen,
  ownerConfig,
  currentUser,
  selectedItem,
  selectedAppName,
  selectedMessageIds,
  onRequestGmailLogin,
  onClose,
  onOrderCompleted,
  onOrderUpdated,
}) => {
  const [buyerName, setBuyerName] = useState('');
  const [buyerGmail, setBuyerGmail] = useState('');
  const [buyerTelegram, setBuyerTelegram] = useState('');
  const [utr, setUtr] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState<StartupOrderReceipt | null>(null);

  const activeItem = selectedItem || BUNDLE_CATALOG_ITEM;
  const amount = resolveItemPrice(
    activeItem,
    ownerConfig.itemPrices,
    ownerConfig.startupPriceInr
  );

  const upiUri = `upi://pay?pa=${encodeURIComponent(
    ownerConfig.upiId
  )}&pn=${encodeURIComponent(ownerConfig.brandName)}&am=${amount}&cu=INR`;

  useEffect(() => {
    if (!isOpen) return;
    setReceipt(null);
    setErrorMsg('');
    setUtr('');
  }, [isOpen, activeItem.id]);

  useEffect(() => {
    if (!isOpen) return;
    if (currentUser) {
      setBuyerName((prev) => prev || currentUser.name || '');
      setBuyerGmail(currentUser.gmail || '');
      setBuyerTelegram((prev) => prev || currentUser.telegramId || '');
    }
  }, [isOpen, currentUser]);

  useEffect(() => {
    if (!isOpen) return;
    QRCode.toDataURL(upiUri, {
      width: 196,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' },
    })
      .then(setQrUrl)
      .catch(() => setQrUrl(''));
  }, [isOpen, upiUri]);

  const checkLiveOrderStatus = async (orderId: string, silent = false) => {
    if (!silent) setCheckingStatus(true);
    try {
      const res = await fetch(
        `/api/startup/order-status?orderId=${encodeURIComponent(orderId)}`
      );
      const data = (await res.json()) as {
        ok?: boolean;
        order?: StartupOrderReceipt;
      };
      if (data.ok && data.order) {
        const updated: StartupOrderReceipt = {
          ...data.order,
          statusMessage:
            data.order.status === 'verified'
              ? 'Payment verified! Aapka Startup Kit unlock ho gaya hai aur Telegram delivery ready hai.'
              : data.order.status === 'revoked'
              ? 'Payment receive na hone ki wajah se order reject/revoke kiya gaya.'
              : 'Payment abhi pending hai — jab ₹' +
                data.order.amountInr +
                ' UPI account me receive confirm hoga tabhi approve hoga.',
        };
        setReceipt(updated);
        if (onOrderUpdated) onOrderUpdated(updated);
      }
    } catch {
      // ignore transient poll errors
    } finally {
      if (!silent) setCheckingStatus(false);
    }
  };

  // Auto-poll every 8s while waiting on a pending payment
  useEffect(() => {
    if (!isOpen || !receipt || receipt.status !== 'pending') return;
    const timer = window.setInterval(() => {
      checkLiveOrderStatus(receipt.orderId, true);
    }, 8000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, receipt?.orderId, receipt?.status]);

  if (!isOpen) return null;

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(ownerConfig.upiId);
    setCopiedUpi(true);
    window.setTimeout(() => setCopiedUpi(false), 1600);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanGmail = (currentUser?.gmail || buyerGmail).trim().toLowerCase();
    const cleanTg = buyerTelegram.trim();
    const cleanUtr = utr.replace(/\s+/g, '').trim();
    const cleanName = buyerName.trim() || cleanGmail.split('@')[0] || cleanTg;

    if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(cleanGmail)) {
      setErrorMsg('Valid @gmail.com email address zaroori hai.');
      return;
    }
    if (!cleanTg) {
      setErrorMsg('Apna Telegram @username ya Numeric Chat ID daalein.');
      return;
    }
    if (!/^\d{12}$/.test(cleanUtr)) {
      setErrorMsg(
        'Sahi 12-digit numeric UPI UTR / Reference number daalein (e.g. 432198765432).'
      );
      return;
    }

    setSubmitting(true);
    const orderId = `ST-${Math.floor(10000 + Math.random() * 89999)}`;
    const msgIds = selectedMessageIds || ownerConfig.defaultMessageIds;
    const appFocus =
      activeItem.id === 'bundle:all-in-one' && selectedAppName
        ? `${activeItem.title} (${selectedAppName})`
        : activeItem.title;
    const formattedTime = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    try {
      const res = await fetch('/api/startup/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          buyerName: cleanName,
          buyerGmail: cleanGmail,
          buyerTelegram: cleanTg,
          itemId: activeItem.id,
          itemCategory: activeItem.category,
          appFocus,
          utr: cleanUtr,
          amountInr: amount,
          createdAt: formattedTime,
          botConfig: {
            botToken: ownerConfig.botToken,
            botUsername: ownerConfig.botUsername,
            vaultChatId: ownerConfig.vaultChatId,
            messageIds: msgIds,
          },
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        verified?: boolean;
        ownerNotified?: boolean;
        error?: string;
        order?: StartupOrderReceipt;
      };

      if (!res.ok || !data.ok || !data.order) {
        setErrorMsg(data.error || 'Order submit nahi ho paya. UTR check karein.');
        setSubmitting(false);
        return;
      }

      const isVerified = data.order.status === 'verified';
      const ownerNotified = Boolean(data.ownerNotified);
      const done: StartupOrderReceipt = {
        ...data.order,
        ownerNotified,
        statusMessage: isVerified
          ? 'Real ₹' +
            amount +
            ' payment verified! Aapka Startup Kit unlock ho gaya hai aur Telegram delivery dispatch ho rahi hai.'
          : ownerNotified
          ? 'Payment approval request seedha Owner ke Telegram Bot me bhej di gayi hai! Neeche "Start Bot" dabakar rakhein — Owner ke Approve karte hi saare panel links aur startup details turant aapko Telegram par mil jayenge.'
          : 'UTR submit ho gaya hai. Jab Owner (' +
            ownerConfig.ownerHandle +
            ') Telegram Bot ya Admin Panel me payment check karke Approve karenge, saare panel links aur startup kit turant unlock ho jayega.',
      };

      setReceipt(done);
      onOrderCompleted(done);
    } catch {
      setErrorMsg('Server se connection nahi ho paya. Thodi der baad try karein.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#0A0B0E] border border-zinc-800 rounded-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <RealAppIcon brand="telegram" className="w-6 h-6 shrink-0" />
            <h2 className="font-display text-base sm:text-lg font-bold text-zinc-100">
              {activeItem.title} · ₹{amount}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setReceipt(null);
              onClose();
            }}
            aria-label="Close checkout"
            className="p-1.5 text-zinc-400 hover:text-zinc-100 rounded-lg hover:bg-zinc-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {receipt ? (
          <div className="p-6 space-y-5">
            {receipt.status === 'verified' ? (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-5 flex items-start gap-3.5">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-display text-base font-bold text-zinc-100">
                    Payment Verified &amp; Kit Unlocked ({receipt.orderId})
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    {receipt.statusMessage}
                  </p>
                  <div className="text-xs font-mono text-emerald-400 pt-1">
                    Gmail: {receipt.buyerGmail} · TG: {receipt.buyerTelegram} · Paid ₹{receipt.amountInr} · UTR {receipt.utr}
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Verified at {receipt.createdAt}
                  </div>
                </div>
              </div>
            ) : receipt.status === 'revoked' ? (
              <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-5 flex items-start gap-3.5">
                <AlertTriangle className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-display text-base font-bold text-zinc-100">
                    Payment Not Confirmed ({receipt.orderId})
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    {receipt.verificationNote ||
                      'Is UTR par owner ko payment receive nahi hui, isliye order approve nahi hua.'}
                  </p>
                  <div className="text-xs font-mono text-red-300 pt-1">
                    UTR: {receipt.utr} · Amount: ₹{receipt.amountInr}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-5 flex items-start gap-3.5">
                <Clock className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <div className="font-display text-base font-bold text-zinc-100">
                    Payment Verification Pending ({receipt.orderId})
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    {receipt.statusMessage}
                  </p>
                  <div className="text-xs font-mono text-amber-300 pt-1">
                    UTR: {receipt.utr} · Expected: ₹{receipt.amountInr} · TG: {receipt.buyerTelegram}
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Auto-checking every 8s — jaise hi payment aayega, turant approve &amp; unlock hoga.
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              {receipt.status === 'verified' ? (
                <>
                  {receipt.claimDeepLink && (
                    <a
                      href={receipt.claimDeepLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs sm:text-sm py-2.5 px-5 rounded-xl transition-colors"
                    >
                      <Send className="w-4 h-4" />
                      <span>Claim Files on Telegram</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(
                      typeof window !== 'undefined' ? window.location.origin : 'https://blackxera-startup.vercel.app'
                    )}&text=${encodeURIComponent(
                      receipt.deliveredKitText ||
                        buildCompleteStartupTelegramText({
                          brandName: ownerConfig.brandName,
                          ownerHandle: ownerConfig.ownerHandle,
                          orderId: receipt.orderId,
                          buyerName: receipt.buyerName,
                          buyerGmail: receipt.buyerGmail,
                          buyerTelegram: receipt.buyerTelegram,
                          utr: receipt.utr,
                          amountInr: receipt.amountInr,
                          siteUrl:
                            typeof window !== 'undefined'
                              ? window.location.origin
                              : 'https://blackxera-startup.vercel.app',
                        })
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-emerald-400 text-xs sm:text-sm font-medium py-2.5 px-4 rounded-xl"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Save Panel Links &amp; Kit to TG Saved Messages</span>
                  </a>
                  {activeItem.unlockedCode && activeItem.deliverableFilename && (
                    <button
                      type="button"
                      onClick={() => {
                        const mime = activeItem.deliverableFilename!.endsWith('.html')
                          ? 'text/html'
                          : activeItem.deliverableFilename!.endsWith('.py')
                          ? 'text/x-python'
                          : 'text/plain';
                        const blob = new Blob([activeItem.unlockedCode!], { type: mime });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = activeItem.deliverableFilename!;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs sm:text-sm font-semibold py-2.5 px-4 rounded-xl"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download {activeItem.deliverableFilename}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const fullText =
                        receipt.deliveredKitText ||
                        buildCompleteStartupTelegramText({
                          brandName: ownerConfig.brandName,
                          ownerHandle: ownerConfig.ownerHandle,
                          orderId: receipt.orderId,
                          buyerName: receipt.buyerName,
                          buyerGmail: receipt.buyerGmail,
                          buyerTelegram: receipt.buyerTelegram,
                          utr: receipt.utr,
                          amountInr: receipt.amountInr,
                          siteUrl:
                            typeof window !== 'undefined'
                              ? window.location.origin
                              : 'https://blackxera-startup.vercel.app',
                        });
                      const blob = new Blob([fullText], { type: 'text/plain' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `BlackXera_Startup_Kit_${receipt.orderId}.txt`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs sm:text-sm font-medium py-2.5 px-4 rounded-xl"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Unlocked Details (.txt)</span>
                  </button>
                </>
              ) : receipt.status === 'pending' ? (
                <>
                  <button
                    type="button"
                    disabled={checkingStatus}
                    onClick={() => checkLiveOrderStatus(receipt.orderId)}
                    className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold text-xs sm:text-sm py-2.5 px-5 rounded-xl transition-colors"
                  >
                    <RefreshCw className={`w-4 h-4 ${checkingStatus ? 'animate-spin' : ''}`} />
                    <span>{checkingStatus ? 'Checking...' : 'Check Payment Status'}</span>
                  </button>
                  {(receipt.claimDeepLink || ownerConfig.botUsername) && (
                    <a
                      href={
                        receipt.claimDeepLink ||
                        `https://t.me/${ownerConfig.botUsername.replace(/^@/, '')}?start=${encodeURIComponent(
                          receipt.orderId
                        )}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-emerald-500/40 text-emerald-400 text-xs sm:text-sm font-medium py-2.5 px-4 rounded-xl"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Start Bot (Auto-Send On Approve)</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <a
                    href={ownerConfig.supportTelegram}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs sm:text-sm font-medium py-2.5 px-4 rounded-xl"
                  >
                    <span>Send Screenshot to {ownerConfig.ownerHandle}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs sm:text-sm font-medium py-2.5 px-5 rounded-xl"
                >
                  Try Another UTR
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitOrder} className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-7 space-y-4">
              <div className="text-xs text-zinc-400 leading-relaxed">
                QR scan karke exact <span className="text-emerald-400 font-semibold">₹{amount}</span> UPI pay karein. Payment receive verify hone ke baad hi kit approve aur Telegram par deliver hogi.
              </div>

              {currentUser ? (
                <div className="bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10px] text-zinc-500">Signed-in Gmail</div>
                      <div className="text-xs font-mono text-zinc-200 truncate">
                        {currentUser.gmail}
                      </div>
                    </div>
                  </div>
                  {onRequestGmailLogin && (
                    <button
                      type="button"
                      onClick={onRequestGmailLogin}
                      className="text-[11px] text-emerald-400 hover:underline shrink-0"
                    >
                      Switch
                    </button>
                  )}
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs text-zinc-400">
                      Your Gmail (@gmail.com)
                    </label>
                    {onRequestGmailLogin && (
                      <button
                        type="button"
                        onClick={onRequestGmailLogin}
                        className="text-[11px] text-emerald-400 hover:underline"
                      >
                        Sign in first
                      </button>
                    )}
                  </div>
                  <input
                    type="email"
                    value={buyerGmail}
                    onChange={(e) => setBuyerGmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    className="w-full bg-black border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm font-mono text-zinc-100 focus:outline-none"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Your Name</label>
                <input
                  type="text"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="e.g. Rahul Verma"
                  className="w-full bg-black border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm text-zinc-100 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Telegram @username or Numeric Chat ID (Auto-Delivery)
                </label>
                <input
                  type="text"
                  value={buyerTelegram}
                  onChange={(e) => setBuyerTelegram(e.target.value)}
                  placeholder="e.g. @username or 612345678"
                  className="w-full bg-black border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm font-mono text-zinc-100 focus:outline-none"
                  required
                />
              </div>

              <div className="bg-black border border-zinc-800 rounded-xl p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] text-zinc-500">Pay ₹{amount} to UPI ID</div>
                  <div className="font-mono text-xs sm:text-sm text-zinc-100 truncate">
                    {ownerConfig.upiId}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg shrink-0"
                >
                  {copiedUpi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Exact 12-Digit UPI UTR / Reference Number
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={utr}
                  onChange={(e) => setUtr(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  minLength={12}
                  maxLength={12}
                  placeholder="e.g. 432198765432"
                  className="w-full bg-black border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm font-mono text-zinc-100 focus:outline-none"
                  required
                />
              </div>

              {errorMsg && (
                <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-2">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold text-sm py-3 rounded-xl transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{submitting ? 'Verifying Payment...' : `Verify ₹${amount} Payment & Unlock`}</span>
              </button>
            </div>

            <div className="md:col-span-5 bg-black border border-zinc-800 rounded-2xl p-5 flex flex-col items-center justify-center text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                <QrCode className="w-4 h-4 text-emerald-400" />
                <span>Scan &amp; Pay Exact ₹{amount}</span>
              </div>
              {qrUrl ? (
                <div className="bg-white p-2.5 rounded-xl">
                  <img src={qrUrl} alt="₹200 Startup UPI QR" className="w-40 h-40 object-contain" />
                </div>
              ) : (
                <div className="w-40 h-40 bg-zinc-900 rounded-xl flex items-center justify-center text-xs text-zinc-500">
                  Loading QR...
                </div>
              )}
              <div className="font-display text-xl font-bold text-emerald-400 tabular-nums">
                ₹{amount} Only
              </div>
              <a
                href={upiUri}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:underline"
              >
                <span>Open UPI App Directly</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <div className="text-[11px] text-zinc-400 leading-relaxed">
                Approval only after payment confirmation ·{' '}
                <a
                  href={ownerConfig.supportTelegram}
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-400 hover:underline font-mono"
                >
                  {ownerConfig.ownerHandle}
                </a>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
