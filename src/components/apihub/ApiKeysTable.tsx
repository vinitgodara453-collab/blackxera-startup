import React, { useState } from 'react';
import {
  Phone,
  Car,
  Mail,
  MessageSquare,
  Share2,
  Wrench,
  Copy,
  Check,
  Play,
  Pause,
  Trash2,
  Search,
  CheckCircle2,
  PauseCircle,
  XCircle,
} from 'lucide-react';
import { ApiCategory, ApiKeyRecord, KeyStatus } from '../../types/apihub';

interface ApiKeysTableProps {
  keys: ApiKeyRecord[];
  onCopyUrl: (url: string, label: string) => void;
  onTestKey: (record: ApiKeyRecord) => void;
  onToggleStatus: (id: string) => void;
  onDeleteKey: (id: string) => void;
}

function CategoryLabel({ category }: { category: ApiCategory }) {
  const map: Record<ApiCategory, { icon: React.ComponentType<{ className?: string }>; text: string }> = {
    number: { icon: Phone, text: 'Number' },
    vehicle: { icon: Car, text: 'Vehicle' },
    email: { icon: Mail, text: 'Email' },
    whatsapp: { icon: MessageSquare, text: 'WhatsApp' },
    social: { icon: Share2, text: 'Social' },
    custom: { icon: Wrench, text: 'Custom' },
  };
  const cfg = map[category] || map.custom;
  const Icon = cfg.icon;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300">
      <Icon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span>{cfg.text}</span>
    </span>
  );
}

function StatusLabel({ status }: { status: KeyStatus }) {
  if (status === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Active</span>
      </span>
    );
  }
  if (status === 'paused') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
        <PauseCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Paused</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-400">
      <XCircle className="w-3.5 h-3.5 shrink-0" />
      <span>Expired</span>
    </span>
  );
}

export const ApiKeysTable: React.FC<ApiKeysTableProps> = ({
  keys,
  onCopyUrl,
  onTestKey,
  onToggleStatus,
  onDeleteKey,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | KeyStatus>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const filtered = keys.filter((k) => {
    const matchesStatus = statusFilter === 'all' || k.status === statusFilter;
    const q = search.toLowerCase();
    const matchesQuery =
      !q ||
      k.label.toLowerCase().includes(q) ||
      k.key.toLowerCase().includes(q) ||
      k.category.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const handleCopy = (id: string, text: string, label: string) => {
    onCopyUrl(text, label);
    setCopiedId(id);
    setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
  };

  const formatExpiry = (expiresAt: number | null) => {
    if (!expiresAt) return 'Lifetime';
    const diff = expiresAt - Date.now();
    if (diff <= 0) return 'Expired';
    const days = Math.ceil(diff / 86400000);
    return `${days}d left`;
  };

  return (
    <section className="bg-[#141418] border border-zinc-800/90 rounded-xl p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-zinc-100">
            API Keys & Live Endpoints
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Copy endpoint URLs for Telegram bots or test responses directly in console.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search key or label..."
              className="w-full sm:w-56 bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg pl-9 pr-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#0C0C0E] border border-zinc-800 rounded-lg">
            {(['all', 'active', 'paused', 'expired'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab
                    ? 'bg-zinc-800 text-amber-400'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-left border-collapse">
          <thead>
            <tr className="border-b border-zinc-800 text-xs font-medium text-zinc-400">
              <th className="py-3 pr-4">Label & Token</th>
              <th className="py-3 px-3">Service</th>
              <th className="py-3 px-3">Gateway Endpoint</th>
              <th className="py-3 px-3 text-right">Usage</th>
              <th className="py-3 px-3">Validity</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 pl-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70 text-sm">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-sm text-zinc-500">
                  No API keys match the current filter.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const endpointUrl = `${origin}/api/v1/query?key=${item.key}&type=${item.category}&q=SAMPLE`;
                const isCopied = copiedId === item.id;
                return (
                  <tr key={item.id} className="hover:bg-zinc-900/40 transition-colors">
                    <td className="py-3.5 pr-4">
                      <div className="font-medium text-zinc-100">{item.label}</div>
                      <div className="font-mono text-xs text-zinc-500 mt-0.5">{item.key}</div>
                    </td>
                    <td className="py-3.5 px-3">
                      <CategoryLabel category={item.category} />
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2 max-w-[270px]">
                        <code className="font-mono text-xs text-zinc-400 bg-[#0C0C0E] border border-zinc-800/80 px-2.5 py-1 rounded truncate">
                          {`/api/v1/query?key=${item.key}&type=${item.category}`}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopy(item.id, endpointUrl, item.label)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1 rounded transition-colors whitespace-nowrap shrink-0"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs text-zinc-300 tabular-nums">
                      {item.usedToday.toLocaleString()} /{' '}
                      {item.rateLimitPerDay > 0 ? item.rateLimitPerDay.toLocaleString() : '∞'}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-xs text-zinc-400 tabular-nums whitespace-nowrap">
                      {formatExpiry(item.expiresAt)}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <StatusLabel status={item.status} />
                    </td>
                    <td className="py-3.5 pl-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onTestKey(item)}
                          title="Test endpoint"
                          className="p-1.5 text-zinc-300 hover:text-amber-400 bg-zinc-800/70 hover:bg-zinc-800 rounded-md transition-colors"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                        {item.status !== 'expired' && (
                          <button
                            type="button"
                            onClick={() => onToggleStatus(item.id)}
                            title={item.status === 'active' ? 'Pause key' : 'Activate key'}
                            className="p-1.5 text-zinc-300 hover:text-zinc-100 bg-zinc-800/70 hover:bg-zinc-800 rounded-md transition-colors"
                          >
                            {item.status === 'active' ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5 text-emerald-400" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteKey(item.id)}
                          title="Delete key"
                          className="p-1.5 text-zinc-400 hover:text-red-400 bg-zinc-800/70 hover:bg-red-500/10 rounded-md transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
