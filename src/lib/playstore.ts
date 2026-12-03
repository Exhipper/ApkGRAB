import { supabase, supabaseAnonKey, supabaseUrl } from '@/lib/supabase';

export interface AppInfo {
  packageName: string;
  title: string;
  developer: string;
  icon: string;
  description: string;
  category: string;
  rating: number | null;
  ratingCount: number | null;
  isFree: boolean;
  price: string | null;
}

export interface RecentApp {
  package_name: string;
  title: string;
  developer: string;
  icon_url: string;
  lookup_count: number;
}

const PACKAGE_RE = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/;

export function extractPackageName(input: string): string | null {
  const value = input.trim();
  if (!value) return null;
  if (PACKAGE_RE.test(value)) return value;

  const idMatch = value.match(/[?&]id=([a-zA-Z0-9_.]+)/);
  if (idMatch && PACKAGE_RE.test(idMatch[1])) return idMatch[1];

  return null;
}

export async function lookupApp(packageName: string): Promise<AppInfo> {
  let res: Response;
  try {
    res = await fetch(`${supabaseUrl}/functions/v1/app-lookup`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ packageName }),
    });
  } catch {
    throw new Error('Network error. Check your connection and try again.');
  }

  const data = await res.json().catch(() => null);
  if (!res.ok || !data || typeof data.title !== 'string') {
    throw new Error(data?.error ?? `Request failed (${res.status})`);
  }
  return data as AppInfo;
}

export async function fetchRecentApps(): Promise<RecentApp[]> {
  const { data, error } = await supabase
    .from('app_lookups')
    .select('package_name, title, developer, icon_url, lookup_count')
    .order('last_looked_up_at', { ascending: false })
    .limit(12);
  if (error) throw error;
  return data ?? [];
}

export type FileType = 'APK' | 'XAPK';

export interface DirectFile {
  url: string;
  fileName: string | null;
  size: number | null;
  version: string | null;
}

export async function resolveDirectFile(packageName: string, type: FileType): Promise<DirectFile> {
  let res: Response;
  try {
    res = await fetch(`${supabaseUrl}/functions/v1/apk-link`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ packageName, type }),
    });
  } catch {
    throw new Error('Network error. Check your connection and try again.');
  }

  const data = await res.json().catch(() => null);
  if (!res.ok || !data || typeof data.url !== 'string' || !data.url.startsWith('https://')) {
    throw new Error(data?.error ?? `Request failed (${res.status})`);
  }
  return data as DirectFile;
}

export function getFileDownloadUrl(packageName: string, type: FileType) {
  return `${supabaseUrl}/functions/v1/apk-file?id=${encodeURIComponent(packageName)}&type=${type}`;
}

export function formatBytes(bytes: number) {
  const mb = bytes / 1024 / 1024;
  return mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(1)} MB`;
}

export interface DownloadSource {
  name: string;
  description: string;
  url: string;
}

export function getMirrorSources(pkg: string): DownloadSource[] {
  const id = encodeURIComponent(pkg);
  return [
    {
      name: 'APKCombo',
      description: 'Choose version, architecture & screen density',
      url: `https://apkcombo.com/downloader/#package=${id}`,
    },
    {
      name: 'APKMirror',
      description: 'Verified, signature-checked uploads',
      url: `https://www.apkmirror.com/?post_type=app_release&searchtype=apk&s=${id}`,
    },
  ];
}
