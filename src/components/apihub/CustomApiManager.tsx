import React, { useState } from 'react';
import { Globe, Plus, Trash2, Play, Power } from 'lucide-react';
import { ApiCategory, CustomApiEndpoint } from '../../types/apihub';

interface CustomApiManagerProps {
  customApis: CustomApiEndpoint[];
  onAddApi: (api: CustomApiEndpoint) => void;
  onToggleApi: (id: string) => void;
  onDeleteApi: (id: string) => void;
  onTestApi: (api: CustomApiEndpoint) => void;
}

export const CustomApiManager: React.FC<CustomApiManagerProps> = ({
  customApis,
  onAddApi,
  onToggleApi,
  onDeleteApi,
  onTestApi,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ApiCategory>('number');
  const [method, setMethod] = useState<'GET' | 'POST'>('GET');
  const [targetUrl, setTargetUrl] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !targetUrl.trim()) return;
    onAddApi({
      id: `capi-${Date.now()}`,
      name: name.trim(),
      category,
      method,
      targetUrl: targetUrl.trim(),
      active: true,
      createdAt: Date.now(),
    });
    setName('');
    setTargetUrl('');
  };

  return (
    <section className="bg-[#141418] border border-zinc-800/90 rounded-xl p-6">
      <div className="flex items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-2.5">
          <Globe className="w-5 h-5 text-amber-400" />
          <h2 className="font-display text-lg font-semibold text-zinc-100">
            Upstream Custom API Endpoints
          </h2>
        </div>
        <span className="text-xs text-zinc-500">Supports {'{query}'} variable binding</span>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-3 pb-6 border-b border-zinc-800/80">
        <div className="lg:col-span-3">
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            Endpoint Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Truecaller Lookup API"
            className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none transition-colors"
            required
          />
        </div>

        <div className="lg:col-span-2">
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ApiCategory)}
            className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg px-3 py-2.5 text-sm text-zinc-100 focus:outline-none transition-colors"
          >
            <option value="number">Number</option>
            <option value="vehicle">Vehicle</option>
            <option value="email">Email</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="social">Social</option>
            <option value="custom">Custom</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            Method
          </label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as 'GET' | 'POST')}
            className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg px-3 py-2.5 text-sm font-mono text-zinc-100 focus:outline-none transition-colors"
          >
            <option value="GET">GET</option>
            <option value="POST">POST</option>
          </select>
        </div>

        <div className="lg:col-span-3">
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            Target URL
          </label>
          <input
            type="url"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="https://api.host.com/v1?q={query}"
            className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg px-3.5 py-2.5 text-sm font-mono text-zinc-100 placeholder:text-zinc-600 focus:outline-none transition-colors"
            required
          />
        </div>

        <div className="lg:col-span-2 flex items-end">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm py-2.5 px-4 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Add API</span>
          </button>
        </div>
      </form>

      <div className="divide-y divide-zinc-800/70 mt-2">
        {customApis.length === 0 ? (
          <div className="py-8 text-center text-sm text-zinc-500">
            No custom upstream APIs configured yet. Add your first URL above.
          </div>
        ) : (
          customApis.map((api) => (
            <div
              key={api.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                  <span>{api.name}</span>
                  <span className="text-zinc-600" aria-hidden="true">·</span>
                  <span className="text-xs font-mono text-amber-400 uppercase">{api.method}</span>
                  <span className="text-zinc-600" aria-hidden="true">·</span>
                  <span className="text-xs text-zinc-400 capitalize">{api.category}</span>
                  <span className="text-zinc-600" aria-hidden="true">·</span>
                  <span className={`text-xs font-medium ${api.active ? 'text-emerald-400' : 'text-zinc-500'}`}>
                    {api.active ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
                <div className="font-mono text-xs text-zinc-500 truncate mt-1">
                  {api.targetUrl}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onTestApi(api)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200 bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded-md transition-colors whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 text-amber-400" />
                  <span>Test</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleApi(api.id)}
                  title={api.active ? 'Disable endpoint' : 'Enable endpoint'}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 bg-zinc-800/70 hover:bg-zinc-700 px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap"
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{api.active ? 'Pause' : 'Enable'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteApi(api.id)}
                  aria-label={`Delete ${api.name}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-red-400 hover:bg-red-500/10 px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
};
