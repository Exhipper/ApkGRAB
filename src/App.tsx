import { useRef, useState } from 'react';
import { Bot } from 'lucide-react';
import SearchBox from '@/components/SearchBox';
import AppResult from '@/components/AppResult';
import RecentApps from '@/components/RecentApps';
import { Faq, HowItWorks } from '@/components/InfoSections';
import { extractPackageName, lookupApp, type AppInfo } from '@/lib/playstore';

function App() {
  const [app, setApp] = useState<AppInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const resultRef = useRef<HTMLDivElement>(null);

  const search = async (input: string) => {
    const pkg = extractPackageName(input);
    if (!pkg) {
      setError('Please paste a valid Google Play link, e.g. https://play.google.com/store/apps/details?id=com.whatsapp');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const info = await lookupApp(pkg);
      setApp(info);
      setRefreshKey((k) => k + 1);
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
    } catch (e) {
      setApp(null);
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const pick = (pkg: string) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    search(pkg);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 antialiased">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute top-1/3 -right-40 h-[400px] w-[400px] rounded-full bg-sky-500/10 blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
      </div>

      <header className="sticky top-0 z-20 border-b border-white/5 bg-slate-950/70 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <a href="#" className="flex items-center gap-2.5 font-bold text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-slate-950">
              <Bot className="h-5 w-5" />
            </span>
            APK<span className="text-emerald-400">Grab</span>
          </a>
          <div className="flex items-center gap-6 text-sm text-slate-400">
            <a href="#how" className="hover:text-white transition">How it works</a>
            <a href="#faq" className="hover:text-white transition">FAQ</a>
          </div>
        </nav>
      </header>

      <main className="relative">
        <section className="mx-auto max-w-6xl px-6 pb-12 pt-20 sm:pt-28 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-4 py-1.5 text-xs font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Free, fast, no sign-up
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold leading-tight tracking-tight text-white sm:text-6xl">
            Any Play Store app,{' '}
            <span className="bg-gradient-to-r from-emerald-300 to-sky-400 bg-clip-text text-transparent">as an APK</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-slate-400">
            Paste a Google Play link and download the latest APK file in seconds.
          </p>
          <div className="mt-10">
            <SearchBox loading={loading} error={error} onSubmit={search} />
          </div>
        </section>

        <div ref={resultRef} className="px-6">
          {app && <AppResult key={app.packageName} app={app} />}
        </div>

        <RecentApps refreshKey={refreshKey} onPick={pick} />
        <HowItWorks />
        <Faq />
      </main>

      <footer className="relative border-t border-white/5">
        <div className="mx-auto max-w-6xl px-6 py-8 text-center text-xs leading-relaxed text-slate-500">
          <p>APKGrab is not affiliated with Google. Android and Google Play are trademarks of Google LLC.</p>
          <p className="mt-1">Only free apps are supported. All apps belong to their respective developers.</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
