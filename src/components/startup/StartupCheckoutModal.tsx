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
} from 'lucide-react';
import { StartupOwnerConfig } from '../../data/startupAppsCatalog';
import { RealAppIcon } from './RealAppIcons';
import { StartupUserSession } from './GmailAuthModal';

export interface StartupOrderReceipt {
  orderId: string;
  buyerName: string;
  buyerGmail: string;
  buyerTelegram: string;
  appFocus: string;
  utr: string;
  amountInr: number;
  status: 'verified' | 'pending' | 'revoked';
  deliveredDirect: boolean;
  claimDeepLink?: string;
  statusMessage: string;
  createdAt: string;
  timestamp?: number;
}

interface StartupCheckoutModalProps {
  isOpen: boolean;
  ownerConfig: StartupOwnerConfig;
  currentUser: StartupUserSession | null;
  selectedAppName?: string;
  selectedMessageIds?: string;
  onRequestGmailLogin?: () => void;
  onClose: () => void;
  onOrderCompleted: (receipt: StartupOrderReceipt) => void;
}

export const StartupCheckoutModal: React.FC<StartupCheckoutModalProps> = ({
  isOpen,
  ownerConfig,
  currentUser,
  selectedAppName,
  selectedMessageIds,
  onRequestGmailLogin,
  onClose,
  onOrderCompleted,
}) => {
  const [buyerName, setBuyerName] = useState('');
  const [buyerGmail, setBuyerGmail] = useState('');
  const [buyerTelegram, setBuyerTelegram] = useState('');
  const [utr, setUtr] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState<StartupOrderReceipt | null>(null);

  const amount = ownerConfig.startupPriceInr || 200;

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
    const upiUri = `upi://pay?pa=${encodeURIComponent(
      ownerConfig.upiId
    )}&pn=${encodeURIComponent(ownerConfig.brandName)}&am=${amount}&cu=INR`;

    QRCode.toDataURL(upiUri, {
      width: 196,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' },
    })
      .then(setQrUrl)
      .catch(() => setQrUrl(''));
  }, [isOpen, ownerConfig.upiId, ownerConfig.brandName, amount]);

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
    const cleanUtr = utr.trim();
    const cleanName = buyerName.trim() || cleanGmail.split('@')[0] || cleanTg;

    if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(cleanGmail)) {
      setErrorMsg('Valid @gmail.com email address zaroori hai.');
      return;
    }
    if (!cleanTg || cleanUtr.length < 8) {
      setErrorMsg('Telegram handle aur kam se kam 8 digit UTR daalein.');
      return;
    }

    setSubmitting(true);
    const orderId = `ST-${Math.floor(10000 + Math.random() * 89999)}`;
    const msgIds = selectedMessageIds || ownerConfig.defaultMessageIds;
    const appFocus = selectedAppName || 'Complete 8-App Kit';
    const productTitle = `${ownerConfig.brandName} · Full Kit + ${appFocus}`;

    let deliveredDirect = false;
    let claimDeepLink = ownerConfig.botUsername
      ? `https://t.me/${ownerConfig.botUsername.replace(/^@/, '')}?start=${orderId}`
      : '';
    let statusMessage =
      'Order confirmed & kit unlocked. Check Telegram delivery link below.';

    try {
      const res = await fetch('/api/telegram/auto-deliver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          productTitle,
          botToken: ownerConfig.botToken,
          botUsername: ownerConfig.botUsername,
          vaultChatId: ownerConfig.vaultChatId,
          messageIds: msgIds,
          buyerTarget: cleanTg,
          credentialText: `Buyer: ${cleanName} (${cleanGmail}) | UTR: ${cleanUtr} | Full 8-App Selling Kit + Saved Messages Bot Unlocked`,
        }),
      });
      const data = (await res.json()) as {
        delivered?: boolean;
        claimDeepLink?: string;
        queuedForUserbot?: boolean;
        needsStart?: boolean;
      };
      if (data.claimDeepLink) claimDeepLink = data.claimDeepLink;
      if (data.delivered) {
        deliveredDirect = true;
        statusMessage =
          'Files & setup links automatically sent to your Telegram account.';
      } else if (data.queuedForUserbot) {
        statusMessage =
          'Order queued — owner Saved Messages dispatcher will forward files to your Telegram.';
      } else if (data.needsStart) {
        statusMessage =
          'Click "Claim Files on Telegram" below so our bot can forward all Vault / Saved Messages items immediately.';
      }
    } catch {
      // keep unlocked offline confirmation
    }

    const formattedTime = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    // Save purchase to server-side Admin Ledger
    try {
      await fetch('/api/startup/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          buyerName: cleanName,
          buyerGmail: cleanGmail,
          buyerTelegram: cleanTg,
          appFocus,
          utr: cleanUtr,
          amountInr: amount,
          deliveredDirect,
          claimDeepLink,
          createdAt: formattedTime,
        }),
      });
    } catch {
      // fallback handled by local state
    }

    const done: StartupOrderReceipt = {
      orderId,
      buyerName: cleanName,
      buyerGmail: cleanGmail,
      buyerTelegram: cleanTg,
      appFocus,
      utr: cleanUtr,
      amountInr: amount,
      status: 'verified',
      deliveredDirect,
      claimDeepLink,
      statusMessage,
      createdAt: formattedTime,
      timestamp: Date.now(),
    };

    setReceipt(done);
    onOrderCompleted(done);
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#0A0B0E] border border-zinc-800 rounded-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <RealAppIcon brand="telegram" className="w-6 h-6 shrink-0" />
            <h2 className="font-display text-base sm:text-lg font-bold text-zinc-100">
              Complete Selling Startup Kit · ₹{amount}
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
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-5 flex items-start gap-3.5">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-display text-base font-bold text-zinc-100">
                  Startup Kit Unlocked ({receipt.orderId})
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {receipt.statusMessage}
                </p>
                <div className="text-xs font-mono text-emerald-400 pt-1">
                  Gmail: {receipt.buyerGmail} · TG: {receipt.buyerTelegram} · Paid ₹{receipt.amountInr} · UTR {receipt.utr}
                </div>
                <div className="text-[11px] text-zinc-400">
                  Recorded at {receipt.createdAt}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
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
              <button
                type="button"
                onClick={() => {
                  setReceipt(null);
                  onClose();
                }}
                className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs sm:text-sm font-medium py-2.5 px-5 rounded-xl"
              >
                Explore Unlocked Guides
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitOrder} className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-7 space-y-4">
              <div className="text-xs text-zinc-400 leading-relaxed">
                Pay <span className="text-emerald-400 font-semibold">₹{amount}</span> once via UPI. Submit your Gmail, Telegram handle/Chat ID &amp; UTR — all 8 app guides, scripts, and Saved Messages files auto-dispatch immediately.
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
                  12-Digit UPI UTR / Reference Number
                </label>
                <input
                  type="text"
                  value={utr}
                  onChange={(e) => setUtr(e.target.value)}
                  minLength={8}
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
                <span>{submitting ? 'Unlocking & Sending...' : `Confirm ₹${amount} & Auto-Deliver`}</span>
              </button>
            </div>

            <div className="md:col-span-5 bg-black border border-zinc-800 rounded-2xl p-5 flex flex-col items-center justify-center text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                <QrCode className="w-4 h-4 text-emerald-400" />
                <span>Scan with any UPI App</span>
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
              <div className="text-[11px] text-zinc-400 leading-relaxed">
                One-time fee · Verified Owner{' '}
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
