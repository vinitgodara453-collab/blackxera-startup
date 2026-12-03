import React, { useState, useEffect } from 'react';
import { X, Play, Terminal, Copy, Check, Loader2 } from 'lucide-react';
import { ApiKeyRecord, CustomApiEndpoint, EndpointTestResult } from '../../types/apihub';

interface EndpointTesterModalProps {
  isOpen: boolean;
  onClose: () => void;
  keys: ApiKeyRecord[];
  customApis: CustomApiEndpoint[];
  initialKey?: ApiKeyRecord | null;
  initialCustomApi?: CustomApiEndpoint | null;
  onRequestCounted?: (keyId: string) => void;
}

export const EndpointTesterModal: React.FC<EndpointTesterModalProps> = ({
  isOpen,
  onClose,
  keys,
  customApis,
  initialKey,
  initialCustomApi,
  onRequestCounted,
}) => {
  const [selectedKeyId, setSelectedKeyId] = useState<string>('');
  const [queryValue, setQueryValue] = useState('9876543210');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<EndpointTestResult | null>(null);
  const [copiedCurl, setCopiedCurl] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialKey) {
      setSelectedKeyId(initialKey.id);
    } else if (keys.length > 0 && !selectedKeyId) {
      setSelectedKeyId(keys[0].id);
    }
    setResult(null);
  }, [isOpen, initialKey, keys]);

  if (!isOpen) return null;

  const activeKey = keys.find((k) => k.id === selectedKeyId);
  const linkedCustomApi =
    initialCustomApi ||
    (activeKey?.customApiId
      ? customApis.find((c) => c.id === activeKey.customApiId)
      : undefined);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const liveUrl = `${origin}/api/v1/query?key=${encodeURIComponent(
    activeKey?.key || 'demo_key'
  )}&type=${encodeURIComponent(activeKey?.category || 'number')}&q=${encodeURIComponent(
    queryValue || 'sample'
  )}`;

  const runTest = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/test-endpoint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: activeKey?.key,
          category: linkedCustomApi?.category || activeKey?.category || 'number',
          query: queryValue,
          targetUrl: linkedCustomApi?.targetUrl,
        }),
      });
      const data = await res.json();
      setResult({
        ok: Boolean(data.ok),
        status: data.status || res.status,
        latencyMs: data.latencyMs || 0,
        url: data.url || liveUrl,
        payload: data.payload ?? data,
        testedAt: new Date().toLocaleTimeString(),
      });
      if (activeKey && onRequestCounted) {
        onRequestCounted(activeKey.id);
      }
    } catch (err) {
      setResult({
        ok: false,
        status: 500,
        latencyMs: 0,
        url: liveUrl,
        payload: { error: err instanceof Error ? err.message : 'Request failed' },
        testedAt: new Date().toLocaleTimeString(),
      });
    } finally {
      setLoading(false);
    }
  };

  const copyCurl = () => {
    const cmd = `curl -s "${liveUrl}"`;
    navigator.clipboard?.writeText(cmd);
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#141418] border border-zinc-800 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-5 h-5 text-amber-400" />
            <h3 className="font-display text-base font-semibold text-zinc-100">
              Live Endpoint Tester
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tester"
            className="p-1.5 text-zinc-400 hover:text-zinc-100 rounded-md hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Select API Key
              </label>
              <select
                value={selectedKeyId}
                onChange={(e) => setSelectedKeyId(e.target.value)}
                className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none"
              >
                {keys.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label} ({k.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Query Parameter (?q=)
              </label>
              <input
                type="text"
                value={queryValue}
                onChange={(e) => setQueryValue(e.target.value)}
                placeholder="e.g. 9876543210 or MH12AB1234"
                className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg px-3 py-2 text-sm font-mono text-zinc-100 focus:outline-none"
              />
            </div>
          </div>

          <div className="bg-[#0C0C0E] border border-zinc-800 rounded-lg p-3 flex items-center justify-between gap-3">
            <code className="font-mono text-xs text-zinc-400 truncate">
              {linkedCustomApi ? linkedCustomApi.targetUrl : liveUrl}
            </code>
            <button
              type="button"
              onClick={copyCurl}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-amber-400 shrink-0 whitespace-nowrap"
            >
              {copiedCurl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCurl ? 'Copied cURL' : 'Copy cURL'}</span>
            </button>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-zinc-300 hover:text-zinc-100 bg-zinc-800/70 hover:bg-zinc-800 rounded-lg transition-colors"
            >
              Close
            </button>
            <button
              type="button"
              onClick={runTest}
              disabled={loading}
              className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-zinc-950 font-semibold text-sm px-5 py-2 rounded-lg transition-colors whitespace-nowrap"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              <span>{loading ? 'Sending...' : 'Run Request'}</span>
            </button>
          </div>

          {result && (
            <div className="border-t border-zinc-800 pt-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <span className={`font-mono font-semibold ${result.ok ? 'text-emerald-400' : 'text-red-400'}`}>
                    HTTP {result.status}
                  </span>
                  <span className="text-zinc-500 tabular-nums">{result.latencyMs} ms</span>
                </div>
                <span className="text-zinc-500 tabular-nums">{result.testedAt}</span>
              </div>
              <pre className="bg-[#0C0C0E] border border-zinc-800 rounded-lg p-3.5 text-xs font-mono text-zinc-200 max-h-60 overflow-auto">
                {JSON.stringify(result.payload, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
