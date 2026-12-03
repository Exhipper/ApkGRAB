import { useEffect, useState } from 'react';
import { Package, TrendingUp } from 'lucide-react';
import { fetchRecentApps, type RecentApp } from '@/lib/playstore';

export default function RecentApps({ refreshKey, onPick }: { refreshKey: number; onPick: (pkg: string) => void }) {
  const [apps, setApps] = useState<RecentApp[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchRecentApps()
      .then((list) => {
        setApps(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [refreshKey]);

  if (failed || apps.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-6 py-16">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
          <TrendingUp className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-2xl font-bold text-white">Recently fetched</h2>
          <p className="text-sm text-slate-400">Apps other people downloaded recently</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {apps.map((app) => (
          <button
            key={app.package_name}
            onClick={() => onPick(app.package_name)}
            className="group flex items-center gap-3 rounded-2xl border border-white/5 bg-slate-900/60 p-3 text-left hover:-translate-y-0.5 hover:border-emerald-400/30 hover:bg-slate-900 transition"
          >
            {app.icon_url ? (
              <img src={app.icon_url} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-xl bg-slate-800 object-cover" />
            ) : (
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-800">
                <Package className="h-5 w-5 text-slate-500" />
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate font-semibold text-white group-hover:text-emerald-300 transition">{app.title}</p>
              <p className="truncate text-xs text-slate-500">{app.developer || app.package_name}</p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
