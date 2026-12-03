import React, { useState } from 'react';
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
} from 'lucide-react';
import { StartupOwnerConfig } from '../../data/startupAppsCatalog';

interface OwnerDeliveryPanelProps {
  isOpen: boolean;
  ownerConfig: StartupOwnerConfig;
  onSave: (updated: StartupOwnerConfig) => void;
  onClose: () => void;
}

export const OwnerDeliveryPanel: React.FC<OwnerDeliveryPanelProps> = ({
  isOpen,
  ownerConfig,
  onSave,
  onClose,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [form, setForm] = useState<StartupOwnerConfig>(ownerConfig);
  const [checkingBot, setCheckingBot] = useState(false);
  const [botResult, setBotResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [testTarget, setTestTarget] = useState('');
  const [testResult, setTestResult] = useState<string | null>(null);
  const [copiedPy, setCopiedPy] = useState(false);

  if (!isOpen) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://blackxera.store';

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
      };
      if (!res.ok || !data.ok) {
        setBotResult({ ok: false, msg: data.error || 'Bot token invalid' });
      } else {
        if (data.botUsername) setForm((prev) => ({ ...prev, botUsername: data.botUsername || '' }));
        setBotResult({
          ok: !data.vaultError,
          msg: data.vaultInfo?.title
            ? `Bot @${data.botUsername} & Vault "${data.vaultInfo.title}" verified.`
            : data.vaultError || `Bot @${data.botUsername} verified.`,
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
          credentialText: 'Test dispatch from Owner Auto-Delivery Console.',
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
      <div className="w-full max-w-3xl bg-[#0A0B0E] border border-zinc-800 rounded-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-400" />
            <h2 className="font-display text-base font-bold text-zinc-100">
              Owner Setup &amp; Saved Messages Auto-Delivery
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close owner console"
            className="p-1.5 text-zinc-400 hover:text-zinc-100 rounded-lg hover:bg-zinc-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!unlocked ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (pin.trim() === ownerConfig.ownerPassword) {
                setUnlocked(true);
                setPinError('');
              } else {
                setPinError('Incorrect owner password (default: admin123).');
              }
            }}
            className="p-8 max-w-sm mx-auto space-y-4"
          >
            <p className="text-xs text-zinc-400 text-center">
              Configure UPI ID, ₹200 price, Bot Token, Vault Channel &amp; Saved Messages script.
            </p>
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Owner password (admin123)"
              className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-2.5 text-sm font-mono text-zinc-100"
              required
            />
            {pinError && <p className="text-xs text-red-400">{pinError}</p>}
            <button
              type="submit"
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm py-2.5 rounded-xl"
            >
              Unlock Owner Setup
            </button>
          </form>
        ) : (
          <div className="p-6 space-y-6">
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
                      supportTelegram: clean ? `https://t.me/${clean}` : form.supportTelegram,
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
                    setForm({ ...form, startupPriceInr: Math.max(1, Number(e.target.value)) })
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
                  onChange={(e) => setForm({ ...form, defaultMessageIds: e.target.value })}
                  placeholder="2,3,4"
                  className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onSave(form)}
                className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2.5 px-5 rounded-xl"
              >
                Save Owner Settings
              </button>
              <button
                type="button"
                disabled={checkingBot || !form.botToken.trim()}
                onClick={handleVerifyBot}
                className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-45 border border-zinc-700 text-zinc-100 text-xs font-medium py-2.5 px-4 rounded-xl"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${checkingBot ? 'animate-spin' : ''}`} />
                <span>Verify Bot &amp; Vault Live</span>
              </button>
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
                <span className="text-xs font-semibold text-zinc-200">
                  Direct Saved Messages Userbot (`saved_delivery.py`)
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
                    {copiedPy ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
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
          </div>
        )}
      </div>
    </div>
  );
};
