import React, { useState } from 'react';
import { ShieldCheck, Lock, Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react';

interface LoginViewProps {
  brandName: string;
  ownerHandle: string;
  onUnlock: (password: string) => Promise<boolean>;
}

export const LoginView: React.FC<LoginViewProps> = ({
  brandName,
  ownerHandle,
  onUnlock,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    setSubmitting(true);
    setError('');
    const ok = await onUnlock(password.trim());
    setSubmitting(false);
    if (!ok) {
      setError('Incorrect master password. Default password is admin123.');
    }
  };

  return (
    <div className="min-h-screen bg-[#0C0C0E] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-[#141418] border border-zinc-800 rounded-xl p-8">
        <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 mx-auto mb-6">
          <ShieldCheck className="w-6 h-6" />
        </div>

        <div className="text-center mb-8">
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-100">
            {brandName}
          </h1>
          <p className="text-sm text-zinc-400 mt-1.5">
            Sign in with your master key to manage API endpoints and client quotas.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="master-password"
              className="block text-xs font-medium text-zinc-400 mb-2"
            >
              Master Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="master-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter master password"
                autoComplete="current-password"
                className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg pl-10 pr-10 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none transition-colors"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-zinc-950 font-semibold text-sm py-2.5 px-4 rounded-lg transition-colors whitespace-nowrap"
          >
            <span>{submitting ? 'Verifying...' : 'Enter Dashboard'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-500">
          <span>Default pass: <code className="text-zinc-300 font-mono">admin123</code></span>
          <span>Maintained by {ownerHandle}</span>
        </div>
      </div>
    </div>
  );
};
