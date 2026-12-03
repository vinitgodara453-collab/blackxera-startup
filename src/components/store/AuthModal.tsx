import React, { useState, useEffect } from 'react';
import { X, Lock, Mail, User, ArrowRight, Zap } from 'lucide-react';
import { StoreUser } from '../../types/store';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'login' | 'register';
  storeName: string;
  onClose: () => void;
  onAuthenticated: (user: StoreUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode,
  storeName,
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [telegramId, setTelegramId] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    const newUser: StoreUser = {
      id: `usr-${Date.now()}`,
      name: name.trim() || email.split('@')[0] || 'Member',
      email: email.trim(),
      telegramId: telegramId.trim() || undefined,
      balanceInr: mode === 'register' ? 50 : 250,
      joinedAt: new Date().toLocaleDateString(),
    };
    onAuthenticated(newUser);
    onClose();
  };

  const handleDemoAccess = () => {
    onAuthenticated({
      id: 'usr-demo',
      name: 'Vinit Godara',
      email: 'demo@blackxera.store',
      telegramId: telegramId.trim() || '@BLACKXERA',
      balanceInr: 250,
      joinedAt: new Date().toLocaleDateString(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0D0E12] border border-zinc-800 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <h2 className="font-display text-lg font-bold text-zinc-100">
            {mode === 'register' ? `Join ${storeName}` : `Sign In to ${storeName}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close auth modal"
            className="p-1.5 text-zinc-400 hover:text-zinc-100 rounded-lg hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Full Name or Handle
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. @BLACKXERA"
                  className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                  required
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Telegram Chat ID or @username (Optional Auto-Delivery)
            </label>
            <input
              type="text"
              value={telegramId}
              onChange={(e) => setTelegramId(e.target.value)}
              placeholder="e.g. 612345678 or @username"
              className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm font-mono text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                minLength={4}
                className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm py-2.5 px-4 rounded-xl transition-colors"
          >
            <span>{mode === 'register' ? 'Create Account' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleDemoAccess}
            className="w-full inline-flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-medium text-xs py-2.5 px-4 rounded-xl transition-colors"
          >
            <Zap className="w-3.5 h-3.5 text-emerald-400" />
            <span>Instant Demo Sign In (₹250 Test Wallet)</span>
          </button>

          <div className="pt-2 text-center text-xs text-zinc-400">
            {mode === 'register' ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-emerald-400 font-semibold hover:underline"
                >
                  Sign In
                </button>
              </>
            ) : (
              <>
                New to {storeName}?{' '}
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="text-emerald-400 font-semibold hover:underline"
                >
                  Create Account
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
