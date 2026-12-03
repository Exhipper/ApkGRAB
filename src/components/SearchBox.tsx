import { useState, type FormEvent } from 'react';
import { ArrowRight, ClipboardPaste, Link2, Loader2, X } from 'lucide-react';

interface Props {
  loading: boolean;
  error: string | null;
  onSubmit: (input: string) => void;
}

const EXAMPLES = [
  { label: 'WhatsApp', pkg: 'com.whatsapp' },
  { label: 'Spotify', pkg: 'com.spotify.music' },
  { label: 'Telegram', pkg: 'org.telegram.messenger' },
];

export default function SearchBox({ loading, error, onSubmit }: Props) {
  const [value, setValue] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(value);
  };

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setValue(text);
        onSubmit(text);
      }
    } catch {
      // clipboard permission denied: user can paste manually
    }
  };

  const tryExample = (pkg: string) => {
    const url = `https://play.google.com/store/apps/details?id=${pkg}`;
    setValue(url);
    onSubmit(url);
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={submit} className="group relative">
        <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-emerald-500/40 via-teal-400/30 to-sky-500/40 blur-lg opacity-60 group-focus-within:opacity-100 transition-opacity duration-500" />
        <div className="relative flex flex-col sm:flex-row items-stretch gap-2 rounded-2xl bg-slate-900/90 border border-white/10 p-2 backdrop-blur">
          <div className="flex flex-1 items-center gap-3 px-3">
            <Link2 className="h-5 w-5 shrink-0 text-emerald-400" />
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Paste a Google Play link or package name"
              className="w-full bg-transparent py-3 text-base text-white placeholder:text-slate-500 focus:outline-none"
              aria-label="Google Play link"
              spellCheck={false}
              autoComplete="off"
            />
            {value && (
              <button
                type="button"
                onClick={() => setValue('')}
                className="rounded-full p-1 text-slate-500 hover:text-white hover:bg-white/10 transition"
                aria-label="Clear"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={paste}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-white transition"
            >
              <ClipboardPaste className="h-4 w-4" />
              Paste
            </button>
            <button
              type="submit"
              disabled={loading || !value.trim()}
              className="flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              {loading ? 'Fetching' : 'Get APK'}
            </button>
          </div>
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300 animate-fade-in">
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm text-slate-400">
        <span>Try:</span>
        {EXAMPLES.map((ex) => (
          <button
            key={ex.pkg}
            onClick={() => tryExample(ex.pkg)}
            className="rounded-full border border-white/10 px-3 py-1 text-slate-300 hover:border-emerald-400/50 hover:text-emerald-300 transition"
          >
            {ex.label}
          </button>
        ))}
      </div>
    </div>
  );
}
