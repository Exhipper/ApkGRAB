import { useState } from 'react';
import { AlertTriangle, Check, Copy, ExternalLink, Package, Star } from 'lucide-react';
import DirectDownload from '@/components/DirectDownload';
import { getMirrorSources, type AppInfo } from '@/lib/playstore';

function formatCount(n: number) {
  return new Intl.NumberFormat('en', { notation: 'compact' }).format(n);
}

export default function AppResult({ app }: { app: AppInfo }) {
  const [copied, setCopied] = useState(false);
  const mirrors = getMirrorSources(app.packageName);

  const copyPkg = async () => {
    try {
      await navigator.clipboard.writeText(app.packageName);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="w-full max-w-3xl mx-auto animate-slide-up">
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80 backdrop-blur shadow-2xl shadow-emerald-950/40">
        <div className="flex flex-col sm:flex-row gap-6 p-6 sm:p-8">
          {app.icon ? (
            <img
              src={app.icon}
              alt={`${app.title} icon`}
              className="h-24 w-24 shrink-0 rounded-[22px] bg-slate-800 object-cover shadow-lg ring-1 ring-white/10"
            />
          ) : (
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[22px] bg-slate-800">
              <Package className="h-10 w-10 text-slate-500" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-bold leading-tight text-white">{app.title}</h2>
            {app.developer && <p className="mt-1 font-medium text-emerald-400">{app.developer}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              {app.rating && (
                <span className="flex items-center gap-1 rounded-full bg-amber-400/10 px-3 py-1 text-amber-300">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {app.rating.toFixed(1)}
                  {app.ratingCount && <span className="text-amber-300/60">({formatCount(app.ratingCount)})</span>}
                </span>
              )}
              {app.category && (
                <span className="rounded-full bg-sky-400/10 px-3 py-1 capitalize text-sky-300">{app.category}</span>
              )}
              <button
                onClick={copyPkg}
                className="flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 font-mono text-xs text-slate-300 hover:bg-white/10 transition"
                title="Copy package name"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span className="truncate max-w-[200px]">{app.packageName}</span>
              </button>
            </div>
            {app.description && (
              <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-slate-400">{app.description}</p>
            )}
          </div>
        </div>

        <div className="border-t border-white/10 bg-slate-950/50 p-6 sm:p-8">
          {app.isFree ? (
            <>
              <DirectDownload packageName={app.packageName} type="APK" variant="primary" />
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <DirectDownload packageName={app.packageName} type="XAPK" variant="secondary" />
                {mirrors.map((s) => (
                  <a
                    key={s.name}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="group rounded-xl border border-white/10 bg-white/[0.02] p-4 hover:border-emerald-400/40 hover:bg-white/5 transition"
                  >
                    <div className="flex items-center justify-between font-semibold text-white">
                      {s.name}
                      <ExternalLink className="h-4 w-4 text-slate-500 group-hover:text-emerald-400 transition" />
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{s.description}</p>
                  </a>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-5 text-amber-200">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">This is a paid app{app.price ? ` (${app.price})` : ''}</p>
                <p className="mt-1 text-sm text-amber-200/80">
                  To respect developers, paid apps can only be downloaded through Google Play.
                </p>
                <a
                  href={`https://play.google.com/store/apps/details?id=${encodeURIComponent(app.packageName)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-amber-100 hover:underline"
                >
                  Open in Google Play <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
