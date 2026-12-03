import { useState } from 'react';
import { ChevronDown, ClipboardCopy, Download, Search, ShieldCheck, Smartphone, Zap } from 'lucide-react';

const STEPS = [
  { icon: ClipboardCopy, title: 'Copy the link', text: 'Open any app on Google Play and copy its link from the address bar or Share menu.' },
  { icon: Search, title: 'Paste it here', text: 'We read the app details straight from Google Play and find the latest release.' },
  { icon: Download, title: 'Download the APK', text: 'Grab the file directly, or pick a specific version from a trusted mirror.' },
];

const FEATURES = [
  { icon: Zap, title: 'Instant', text: 'No sign-up, no waiting rooms, no captchas.' },
  { icon: ShieldCheck, title: 'Original files', text: 'APKs come from well-known mirrors that keep the developer signature intact.' },
  { icon: Smartphone, title: 'Works everywhere', text: 'Use it from your phone or desktop browser.' },
];

const FAQS = [
  { q: 'Which links are supported?', a: 'Any Google Play app link (play.google.com/store/apps/details?id=...), market:// links, or just the package name like com.whatsapp.' },
  { q: 'How do I install an APK?', a: 'Open the downloaded file on your Android device. If asked, allow "Install unknown apps" for your browser or file manager, then tap Install.' },
  { q: 'What is the difference between APK and XAPK?', a: 'Large apps and games are split into several files. XAPK bundles them together. Use an installer like APKPure or SAI to install XAPK files.' },
  { q: 'Can I download paid apps?', a: 'No. Paid apps should be purchased on Google Play to support their developers. This tool only works with free apps.' },
  { q: 'Is it safe?', a: 'Files are served by popular third-party mirrors that verify signatures, but we do not host or scan them ourselves. Only install apps from developers you trust.' },
];

export function HowItWorks() {
  return (
    <section id="how" className="mx-auto max-w-6xl px-6 py-16">
      <h2 className="text-center text-3xl font-bold text-white">How it works</h2>
      <p className="mt-2 text-center text-slate-400">Three steps, a few seconds.</p>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <div key={s.title} className="relative rounded-2xl border border-white/5 bg-slate-900/60 p-6 hover:border-emerald-400/20 transition">
            <span className="absolute right-6 top-6 text-5xl font-bold text-white/[0.04]">0{i + 1}</span>
            <s.icon className="h-8 w-8 text-emerald-400" />
            <h3 className="mt-4 text-lg font-semibold text-white">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{s.text}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="flex gap-4 rounded-2xl p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-400">
              <f.icon className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-semibold text-white">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-400">{f.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="mx-auto max-w-3xl px-6 py-16">
      <h2 className="text-center text-3xl font-bold text-white">Questions</h2>
      <div className="mt-10 divide-y divide-white/5 rounded-2xl border border-white/5 bg-slate-900/60">
        {FAQS.map((f, i) => (
          <div key={f.q}>
            <button
              onClick={() => setOpen(open === i ? null : i)}
              className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-semibold text-white hover:text-emerald-300 transition"
              aria-expanded={open === i}
            >
              {f.q}
              <ChevronDown className={`h-5 w-5 shrink-0 text-slate-500 transition-transform duration-300 ${open === i ? 'rotate-180' : ''}`} />
            </button>
            <div className={`grid transition-all duration-300 ${open === i ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
              <p className="overflow-hidden px-6 text-sm leading-relaxed text-slate-400">
                <span className="block pb-5">{f.a}</span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
