import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Download, Info, Loader2, RotateCw } from 'lucide-react';
import { formatBytes, getFileDownloadUrl, resolveDirectFile, type DirectFile, type FileType } from '@/lib/playstore';

interface Props {
  packageName: string;
  type: FileType;
  variant: 'primary' | 'secondary';
}

const LABELS: Record<FileType, { title: string; text: string }> = {
  APK: { title: 'Download APK', text: 'Latest version, single installable file' },
  XAPK: { title: 'Download XAPK', text: 'For large apps & games with split files' },
};

const IN_FRAME = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();

const PRIMARY_CLASS =
  'group flex w-full items-center justify-between gap-4 rounded-2xl bg-emerald-500 px-6 py-5 text-left text-slate-950 hover:bg-emerald-400 active:scale-[0.99] transition shadow-lg shadow-emerald-500/20';
const SECONDARY_CLASS =
  'group flex flex-1 w-full flex-col rounded-xl border border-white/10 bg-white/[0.02] p-4 text-left hover:border-emerald-400/40 hover:bg-white/5 transition';

export default function DirectDownload({ packageName, type, variant }: Props) {
  const [file, setFile] = useState<DirectFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const label = LABELS[type];
  const isPrimary = variant === 'primary';

  const prepare = useCallback(() => {
    let cancelled = false;
    setFile(null);
    setError(null);
    resolveDirectFile(packageName, type)
      .then((result) => !cancelled && setFile(result))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Download unavailable.'));
    return () => {
      cancelled = true;
    };
  }, [packageName, type]);

  useEffect(() => prepare(), [prepare]);

  const loading = !file && !error;
  const details = file
    ? [file.version && `v${file.version}`, file.size && formatBytes(file.size)].filter(Boolean).join(' · ') || label.text
    : loading
      ? 'Preparing download link...'
      : label.text;

  const icon = loading ? (
    <Loader2 className={isPrimary ? 'h-6 w-6 animate-spin' : 'h-4 w-4 animate-spin text-emerald-400'} />
  ) : error ? (
    <RotateCw className={isPrimary ? 'h-6 w-6' : 'h-4 w-4 text-slate-500 group-hover:text-emerald-400 transition'} />
  ) : (
    <Download className={isPrimary ? 'h-6 w-6' : 'h-4 w-4 text-slate-500 group-hover:text-emerald-400 transition'} />
  );

  const content = isPrimary ? (
    <>
      <div>
        <div className="text-lg font-bold">{error ? 'Try again' : label.title}</div>
        <div className="text-sm text-slate-900/70">{details}</div>
      </div>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-950/10 group-hover:translate-y-0.5 transition-transform">
        {icon}
      </span>
    </>
  ) : (
    <>
      <span className="flex w-full items-center justify-between font-semibold text-white">
        {error ? `Retry ${type}` : label.title}
        {icon}
      </span>
      <span className="mt-1 text-xs leading-relaxed text-slate-400">{details}</span>
    </>
  );

  const className = isPrimary ? PRIMARY_CLASS : SECONDARY_CLASS;

  return (
    <div className={isPrimary ? '' : 'flex h-full flex-col'}>
      {file ? (
        <a
          href={getFileDownloadUrl(packageName, type, file.backend)}
          target={IN_FRAME ? '_blank' : undefined}
          rel="noopener noreferrer nofollow"
          className={className}
        >
          {content}
        </a>
      ) : (
        <button
          onClick={error ? prepare : undefined}
          disabled={loading}
          className={`${className} ${loading ? 'cursor-wait opacity-80' : ''}`}
        >
          {content}
        </button>
      )}

      {isPrimary && IN_FRAME && (
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          This page is shown inside another site, which may block downloads. Open it directly in your browser if the download doesn't start.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 flex items-start gap-2 text-sm text-red-300 animate-fade-in">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
