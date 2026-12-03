import React, { useState } from 'react';
import { SlidersHorizontal, Lock, LogOut, Download, RotateCcw, Save } from 'lucide-react';
import { HubSettings } from '../../types/apihub';

interface SettingsSectionProps {
  settings: HubSettings;
  onSaveSettings: (updated: HubSettings) => void;
  onExportJson: () => void;
  onResetDefaults: () => void;
  onLogout: () => void;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  settings,
  onSaveSettings,
  onExportJson,
  onResetDefaults,
  onLogout,
}) => {
  const [form, setForm] = useState<HubSettings>(settings);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(form);
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Column 1 & 2: General & Security Form */}
      <form
        onSubmit={handleSave}
        className="lg:col-span-2 bg-[#141418] border border-zinc-800/90 rounded-xl p-6 space-y-5"
      >
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal className="w-5 h-5 text-amber-400" />
          <h2 className="font-display text-lg font-semibold text-zinc-100">
            Hub Configuration & Security
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Panel Brand Name
            </label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg px-3.5 py-2 text-sm text-zinc-100 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Owner Handle
            </label>
            <input
              type="text"
              value={form.ownerHandle}
              onChange={(e) => setForm({ ...form, ownerHandle: e.target.value })}
              className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg px-3.5 py-2 text-sm text-zinc-100 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Telegram Support Link
            </label>
            <input
              type="url"
              value={form.telegramUrl}
              onChange={(e) => setForm({ ...form, telegramUrl: e.target.value })}
              className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg px-3.5 py-2 text-sm font-mono text-zinc-100 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Master Dashboard Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={form.masterPassword}
                onChange={(e) => setForm({ ...form, masterPassword: e.target.value })}
                className="w-full bg-[#0C0C0E] border border-zinc-800 focus:border-amber-500 rounded-lg pl-9 pr-3 py-2 text-sm font-mono text-zinc-100 focus:outline-none"
                required
              />
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.maintenanceMode}
              onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
              className="w-4 h-4 accent-amber-500 rounded"
            />
            <div>
              <div className="text-sm font-medium text-zinc-200">Maintenance Mode</div>
              <div className="text-xs text-zinc-500">Pause incoming /api/v1/query requests temporarily</div>
            </div>
          </label>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm py-2 px-5 rounded-lg transition-colors whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>

      {/* Column 3: Data & Session Controls */}
      <div className="bg-[#141418] border border-zinc-800/90 rounded-xl p-6 flex flex-col justify-between space-y-4">
        <div>
          <h3 className="font-display text-base font-semibold text-zinc-100">
            Session & Data Controls
          </h3>
          <p className="text-xs text-zinc-500 mt-1">
            Export API keys backup, reset sample records, or lock dashboard session.
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onExportJson}
            className="w-full inline-flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-sm font-medium py-2.5 px-4 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-amber-400" />
            <span>Export Keys JSON</span>
          </button>

          <button
            type="button"
            onClick={onResetDefaults}
            className="w-full inline-flex items-center justify-center gap-2 bg-zinc-800/60 hover:bg-zinc-800 text-zinc-300 text-sm font-medium py-2.5 px-4 rounded-lg transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Default Data</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="w-full inline-flex items-center justify-center gap-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-sm font-medium py-2.5 px-4 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Lock & Sign Out</span>
          </button>
        </div>
      </div>
    </section>
  );
};
