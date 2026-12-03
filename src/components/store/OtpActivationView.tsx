import React, { useState, useEffect } from 'react';
import { ShieldCheck, Globe, Search, Zap, MessageSquare } from 'lucide-react';
import { OTP_APPS_LIST, OTP_COUNTRIES } from '../../data/storeCatalog';
import { OtpAppOption, OtpCountryRoute } from '../../types/store';

interface OtpActivationViewProps {
  initialAppId?: string;
  onOrderOtp: (app: OtpAppOption, country: OtpCountryRoute, priceInr: number) => void;
}

export const OtpActivationView: React.FC<OtpActivationViewProps> = ({
  initialAppId,
  onOrderOtp,
}) => {
  const [selectedAppId, setSelectedAppId] = useState(initialAppId || 'wa');
  const [selectedCountryId, setSelectedCountryId] = useState('in');
  const [appSearch, setAppSearch] = useState('');

  useEffect(() => {
    if (initialAppId) {
      setSelectedAppId(initialAppId);
    }
  }, [initialAppId]);

  const filteredApps = OTP_APPS_LIST.filter((app) =>
    app.name.toLowerCase().includes(appSearch.toLowerCase())
  );

  const selectedApp =
    OTP_APPS_LIST.find((a) => a.id === selectedAppId) || OTP_APPS_LIST[0];
  const selectedCountry =
    OTP_COUNTRIES.find((c) => c.id === selectedCountryId) || OTP_COUNTRIES[0];

  const finalPrice = Math.max(
    8,
    Math.round(selectedApp.basePriceInr * selectedCountry.multiplier)
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-800/80 pb-5">
        <div className="text-xs font-medium text-emerald-400">
          Server 2 &amp; 3 · Fresh OTP Routes
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-100 mt-1">
          WhatsApp &amp; All App OTP Activations
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Pick any supported app and country route to generate a fresh virtual number and receive SMS OTPs live.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Step 1: Select App */}
        <div className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-zinc-100">
              1. Select Service
            </h2>
            <span className="text-xs text-zinc-500">100+ routes</span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={appSearch}
              onChange={(e) => setAppSearch(e.target.value)}
              placeholder="Search app (WhatsApp, Gmail...)"
              className="w-full bg-[#060608] border border-zinc-800 focus:border-emerald-500 rounded-xl pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
            {filteredApps.map((app) => {
              const active = app.id === selectedApp.id;
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => setSelectedAppId(app.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-emerald-500/12 border-emerald-500/40 text-zinc-100'
                      : 'bg-[#060608] border-zinc-800/80 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {app.id === 'wa' ? (
                      <MessageSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <ShieldCheck className="w-4 h-4 text-zinc-400 shrink-0" />
                    )}
                    <div>
                      <div className="text-sm font-medium">{app.name}</div>
                      <div className="text-[11px] text-zinc-500">
                        Success {app.successRate}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-emerald-400 tabular-nums">
                    from ₹{app.basePriceInr}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Select Country */}
        <div className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-zinc-100">
              2. Select Country
            </h2>
            <span className="text-xs text-zinc-500">Auto-refreshed stock</span>
          </div>

          <div className="space-y-2">
            {OTP_COUNTRIES.map((country) => {
              const active = country.id === selectedCountry.id;
              const routePrice = Math.max(
                8,
                Math.round(selectedApp.basePriceInr * country.multiplier)
              );
              return (
                <button
                  key={country.id}
                  type="button"
                  onClick={() => setSelectedCountryId(country.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-emerald-500/12 border-emerald-500/40 text-zinc-100'
                      : 'bg-[#060608] border-zinc-800/80 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-sm font-medium">
                        {country.name}{' '}
                        <span className="font-mono text-xs text-zinc-500">
                          {country.dialCode}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-500 tabular-nums">
                        {country.availableCount} numbers ready
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-semibold text-zinc-100 tabular-nums">
                    ₹{routePrice}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3: Activation Checkout Summary */}
        <div className="bg-[#0D0E12] border border-zinc-800/90 rounded-2xl p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="text-xs font-medium text-emerald-400">
              Instant Number Allocation
            </div>
            <h2 className="font-display text-xl font-bold text-zinc-100">
              {selectedApp.name} · {selectedCountry.name}
            </h2>

            <div className="space-y-2.5 pt-2 border-t border-zinc-800/80 text-xs">
              <div className="flex items-center justify-between text-zinc-400">
                <span>Dial Code</span>
                <span className="font-mono text-zinc-200">{selectedCountry.dialCode}</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>Delivery Rate</span>
                <span className="text-emerald-400 font-medium">{selectedApp.successRate}</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>Auto Refund</span>
                <span className="text-zinc-200">If OTP not received in 15 min</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-800/80 space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-zinc-400">Activation Charge</span>
              <span className="font-display text-3xl font-bold text-zinc-100 tabular-nums">
                ₹{finalPrice}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onOrderOtp(selectedApp, selectedCountry, finalPrice)}
              className="w-full inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm py-3 px-5 rounded-xl transition-colors whitespace-nowrap"
            >
              <Zap className="w-4 h-4" />
              <span>Get Virtual Number</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
