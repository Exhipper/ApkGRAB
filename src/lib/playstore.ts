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

// The live site (Hostinger) runs its own PHP scripts in ./api; the Bolt preview can't run PHP, so it uses the edge functions.
const USE_HOSTINGER_API = !import.meta.env.DEV;

type Backend = 'hostinger' | 'cloud';

async function postJson(
  backend: Backend,
  hostingerScript: string,
  edgeFunction: string,
  payload: unknown,
): Promise<Record<string, unknown> | null> {
  const url = backend === 'hostinger' ? `./api/${hostingerScript}` : `${supabaseUrl}/functions/v1/${edgeFunction}`;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (backend === 'cloud') headers.Authorization = `Bearer ${supabaseAnonKey}`;

  let res: Response;
  try {
    res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(payload) });
  } catch {
    throw new Error('Network error. Check your connection and try again.');
  }

  const data = await res.json().catch(() => null);
  if (!res.ok || !data || typeof data !== 'object') {
    throw new Error(typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data;
}

const DEFAULT_BACKEND: Backend = USE_HOSTINGER_API ? 'hostinger' : 'cloud';

export async function lookupApp(packageName: string): Promise<AppInfo> {
  const data = await postJson(DEFAULT_BACKEND, 'lookup.php', 'app-lookup', { packageName });
  if (typeof data?.title !== 'string') throw new Error('Something went wrong. Please try again.');
  return data as unknown as AppInfo;
}

export async function fetchRecentApps(): Promise<RecentApp[]> {
  if (USE_HOSTINGER_API) {
    const res = await fetch('./api/recent.php');
    const data = await res.json().catch(() => null);
    if (!res.ok || !Array.isArray(data)) throw new Error('Could not load recent apps.');
    return data as RecentApp[];
  }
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
  backend: Backend;
}

async function resolveVia(backend: Backend, packageName: string, type: FileType): Promise<DirectFile> {
  const data = await postJson(backend, 'link.php', 'apk-link', { packageName, type });
  if (typeof data?.url !== 'string' || !data.url.startsWith('https://')) {
    throw new Error('Couldn\'t prepare the download. Please try again.');
  }
  return { ...(data as unknown as Omit<DirectFile, 'backend'>), backend };
}

// If the Hostinger server is refused by the file source, fall back to the cloud functions.
export async function resolveDirectFile(packageName: string, type: FileType): Promise<DirectFile> {
  if (DEFAULT_BACKEND === 'cloud') return resolveVia('cloud', packageName, type);
  try {
    return await resolveVia('hostinger', packageName, type);
  } catch (hostingerError) {
    try {
      return await resolveVia('cloud', packageName, type);
    } catch {
      throw hostingerError;
    }
  }
}

export function getFileDownloadUrl(packageName: string, type: FileType, backend: Backend) {
  const query = `id=${encodeURIComponent(packageName)}&type=${type}`;
  return backend === 'hostinger' ? `./api/file.php?${query}` : `${supabaseUrl}/functions/v1/apk-file?${query}`;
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
