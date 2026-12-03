import React from 'react';
import { KeyRound, Activity, Globe, Clock } from 'lucide-react';
import { ApiKeyRecord, CustomApiEndpoint } from '../../types/apihub';

interface StatsStripProps {
  keys: ApiKeyRecord[];
  customApis: CustomApiEndpoint[];
  maintenanceMode: boolean;
}

export const StatsStrip: React.FC<StatsStripProps> = ({
  keys,
  customApis,
  maintenanceMode,
}) => {
  const activeCount = keys.filter((k) => k.status === 'active').length;
  const expiredCount = keys.filter((k) => k.status === 'expired' || k.status === 'paused').length;
  const totalRequests = keys.reduce((acc, k) => acc + k.totalRequests, 0);
  const activeCustomCount = customApis.filter((a) => a.active).length;

  const cards = [
    {
      label: 'Active API Keys',
      value: activeCount.toLocaleString(),
      sub: `${keys.length} total keys`,
      icon: KeyRound,
      accent: 'text-amber-400',
    },
    {
      label: 'Total Requests Served',
      value: totalRequests.toLocaleString(),
      sub: 'Across all endpoints',
      icon: Activity,
      accent: 'text-emerald-400',
    },
    {
      label: 'Upstream Custom APIs',
      value: activeCustomCount.toLocaleString(),
      sub: `${customApis.length} configured`,
      icon: Globe,
      accent: 'text-zinc-200',
    },
    {
      label: 'Expired or Paused',
      value: expiredCount.toLocaleString(),
      sub: maintenanceMode ? 'Gateway paused' : 'Gateway operational',
      icon: Clock,
      accent: expiredCount > 0 ? 'text-red-400' : 'text-zinc-400',
    },
  ];

  return (
    <section aria-label="Gateway Metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="bg-[#141418] border border-zinc-800/90 rounded-xl p-5 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-zinc-400">{card.label}</span>
              <Icon className={`w-4 h-4 ${card.accent}`} />
            </div>
            <div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-zinc-100 tabular-nums tracking-tight">
                {card.value}
              </div>
              <div className="text-xs text-zinc-500 mt-1">{card.sub}</div>
            </div>
          </div>
        );
      })}
    </section>
  );
};
