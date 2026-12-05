import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  LogOut,
  Mail,
  Send,
  User,
  X,
} from 'lucide-react';
import { RealAppIcon } from './RealAppIcons';

export interface StartupUserSession {
  id: string;
  name: string;
  gmail: string;
  telegramId: string;
  joinedAt: string;
  lastLoginAt: string;
  isAdmin?: boolean;
}

export interface ServerPurchaseOrder {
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
  deliveredDirect: boolean;
  claimDeepLink?: string;
  deliveredKitText?: string;
  createdAt: string;
  timestamp: number;
}

interface GmailAuthModalProps {
  isOpen: boolean;
  currentUser: StartupUserSession | null;
  botUsername?: string;
  pendingCheckoutAfterLogin?: boolean;
  onAuthSuccess: (
    user: StartupUserSession,
    serverOrders?: ServerPurchaseOrder[],
    hasBotActivation?: boolean
  ) => void;
  onLogout: () => void;
  onProceedToCheckout?: () => void;
  onOpenAdmin?: () => void;
  onClose: () => void;
}

export const GmailAuthModal: React.FC<GmailAuthModalProps> = ({
  isOpen,
  currentUser,
  botUsername = '',
  pendingCheckoutAfterLogin = false,
  onAuthSuccess,
  onLogout,
  onProceedToCheckout,
  onOpenAdmin,
  onClose,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [gmail, setGmail] = useState('');
  const [telegramId, setTelegramId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [justLoggedInBot, setJustLoggedInBot] = useState<{
    link: string;
    botUsername: string;
  } | null>(null);

  if (!isOpen) return null;

  const cleanFallbackBot = (botUsername || '').replace(/^@/, '').trim();
  const activeBotUsername = justLoggedInBot?.botUsername || cleanFallbackBot;
  const activeBotLink =
    justLoggedInBot?.link ||
    (currentUser && cleanFallbackBot
      ? `https://t.me/${cleanFallbackBot}?start=login_${encodeURIComponent(currentUser.id)}`
      : '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanGmail = gmail.trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(cleanGmail)) {
      setError('Sirf valid @gmail.com address daalein (e.g. name@gmail.com).');
      return;
    }
    if (password.trim().length < 4) {
      setError('Password kam se kam 4 characters ka rakhein.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/startup/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          name: name.trim(),
          gmail: cleanGmail,
          telegramId: telegramId.trim(),
          password: password.trim(),
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        user?: StartupUserSession;
        orders?: ServerPurchaseOrder[];
        botUsername?: string;
        botStartLink?: string;
      };

      if (!res.ok || !data.ok || !data.user) {
        setError(data.error || 'Gmail login fail ho gaya. Dobara try karein.');
        setLoading(false);
        return;
      }

      setPassword('');
      const resolvedBot = (data.botUsername || cleanFallbackBot).replace(/^@/, '').trim();
      const resolvedLink =
        data.botStartLink ||
        (resolvedBot
          ? `https://t.me/${resolvedBot}?start=login_${encodeURIComponent(data.user.id)}`
          : '');

      if (resolvedLink) {
        setJustLoggedInBot({ link: resolvedLink, botUsername: resolvedBot });
      }
      onAuthSuccess(data.user, data.orders, Boolean(resolvedLink));
    } catch {
      setError('Server se connection nahi ho paya. Thodi der baad try karein.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0A0B0E] border border-zinc-800 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <RealAppIcon brand="gmail" className="w-6 h-6 shrink-0" />
            <h2 className="font-display text-base font-bold text-zinc-100">
              {currentUser ? 'Your Gmail Account' : 'Gmail Account Login'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setJustLoggedInBot(null);
              onClose();
            }}
            aria-label="Close Gmail account dialog"
            className="p-1.5 text-zinc-400 hover:text-zinc-100 rounded-lg hover:bg-zinc-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {currentUser ? (
          <div className="p-6 space-y-4">
            <div className="bg-black border border-zinc-800 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Signed in with Gmail</span>
              </div>
              <div className="font-display text-lg font-bold text-zinc-100">
                {currentUser.name}
              </div>
              <div className="text-xs font-mono text-zinc-300 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-zinc-500" />
                <span>{currentUser.gmail}</span>
              </div>
              {currentUser.telegramId && (
                <div className="text-xs font-mono text-zinc-400 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-zinc-500" />
                  <span>TG: {currentUser.telegramId}</span>
                </div>
              )}
              <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between text-[11px] text-zinc-500">
                <span>Joined: {currentUser.joinedAt}</span>
                <span>Last login: {currentUser.lastLoginAt}</span>
              </div>
            </div>

            {activeBotLink ? (
              <div className="bg-emerald-500/10 border border-emerald-500/35 rounded-xl p-4 space-y-2.5">
                <div className="text-xs font-semibold text-emerald-400">
                  Telegram Bot Web Login Se Link Karein
                </div>
                <p className="text-[11px] text-zinc-300 leading-relaxed">
                  Neeche button dabakar <span className="font-mono text-zinc-100">@{activeBotUsername}</span> par <span className="font-mono text-emerald-300">Start</span> karein — aapka Bot account turant on ho jayega aur payment approve hote hi saare panel links seedha DM me aa jayenge.
                </p>
                <a
                  href={activeBotLink}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2.5 px-4 rounded-xl transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Activate @{activeBotUsername} on Telegram</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ) : currentUser.isAdmin && onOpenAdmin ? (
              <div className="bg-amber-500/10 border border-amber-500/35 rounded-xl p-4 space-y-2.5">
                <div className="text-xs font-semibold text-amber-300">
                  Telegram Bot Abhi Website Se Connect Nahi Hai
                </div>
                <p className="text-[11px] text-zinc-300 leading-relaxed">
                  Admin Panel → UPI &amp; Saved Msg Setup me apna @BotFather Bot Token paste karke &quot;Save &amp; Connect Bot&quot; dabayein taaki buyers direct Bot on kar sakein.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setJustLoggedInBot(null);
                    onOpenAdmin();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs py-2.5 px-4 rounded-xl transition-colors"
                >
                  <span>Open Admin Panel &amp; Connect Bot</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-4 space-y-2">
                <div className="text-xs font-semibold text-zinc-200">
                  Direct Owner Telegram Verification
                </div>
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  ₹200 payment submit karne ke baad aapko website par instant download aur official owner support milega.
                </p>
                <a
                  href="https://t.me/DEVELOPERxEra"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:underline"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>DM Owner @DEVELOPERxEra on Telegram</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              {onProceedToCheckout && (
                <button
                  type="button"
                  onClick={() => {
                    setJustLoggedInBot(null);
                    onProceedToCheckout();
                  }}
                  className={`flex-1 inline-flex items-center justify-center gap-2 font-semibold text-xs sm:text-sm py-2.5 px-4 rounded-xl transition-colors ${
                    activeBotLink
                      ? 'bg-zinc-900 hover:bg-zinc-800 border border-emerald-500/40 text-emerald-400'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950'
                  }`}
                >
                  <span>
                    {pendingCheckoutAfterLogin ? 'Continue to ₹200 Payment' : 'Open ₹200 Checkout'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setJustLoggedInBot(null);
                  onLogout();
                }}
                className="inline-flex items-center justify-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs sm:text-sm font-medium py-2.5 px-4 rounded-xl transition-colors"
              >
                <LogOut className="w-4 h-4 text-zinc-400" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {pendingCheckoutAfterLogin && (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3.5 py-2.5 text-xs text-emerald-300">
                ₹200 Startup Kit buy karne se pehle apna <span className="font-mono font-semibold">@gmail.com</span> login karein taaki aapke orders aur files safe rahein.
              </div>
            )}

            <div className="grid grid-cols-2 gap-1 p-1 bg-black border border-zinc-800 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                  mode === 'register'
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                  mode === 'login'
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Sign In
              </button>
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Verma"
                  className="w-full bg-black border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 focus:outline-none"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Gmail Address (@gmail.com)
              </label>
              <input
                type="email"
                value={gmail}
                onChange={(e) => setGmail(e.target.value)}
                placeholder="yourname@gmail.com"
                className="w-full bg-black border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm font-mono text-zinc-100 focus:outline-none"
                required
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Telegram @username or Chat ID (Optional)
                </label>
                <input
                  type="text"
                  value={telegramId}
                  onChange={(e) => setTelegramId(e.target.value)}
                  placeholder="e.g. @username or 612345678"
                  className="w-full bg-black border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm font-mono text-zinc-100 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={4}
                placeholder="Min 4 characters"
                className="w-full bg-black border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm font-mono text-zinc-100 focus:outline-none"
                required
              />
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-3.5 py-2.5 text-xs text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold text-sm py-3 rounded-xl transition-colors"
            >
              <span>
                {loading
                  ? 'Please wait...'
                  : mode === 'register'
                  ? 'Create Gmail Account & Continue'
                  : 'Sign In with Gmail'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
