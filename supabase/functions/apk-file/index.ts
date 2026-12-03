const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, Range",
  "Access-Control-Expose-Headers": "Content-Length, Content-Range, Content-Disposition",
};

const PACKAGE_RE = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/;
const ALLOWED_FILE_HOSTS = ["winudf.com", "apkpure.com", "apkpure.net"];
const UA = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36";

function errorPage(message: string, status: number) {
  return new Response(
    `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Download unavailable</title><body style="font-family:system-ui;background:#020617;color:#e2e8f0;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;text-align:center"><div><h1 style="font-size:20px">Download unavailable</h1><p style="color:#94a3b8">${message}</p></div></body>`,
    { status, headers: { ...corsHeaders, "Content-Type": "text/html; charset=utf-8" } },
  );
}

function isAllowedHost(host: string) {
  return ALLOWED_FILE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
}

async function followToFile(start: string): Promise<URL | null> {
  let current = new URL(start);
  for (let i = 0; i < 5; i++) {
    const res = await fetch(current, { method: "GET", redirect: "manual", headers: { "User-Agent": UA, Accept: "text/html" } });
    await res.body?.cancel();
    const location = res.headers.get("location");
    if (res.status < 300 || res.status >= 400 || !location) return i === 0 ? null : current;
    const next = new URL(location, current);
    if (next.protocol !== "https:" || !isAllowedHost(next.hostname)) return null;
    if (next.hostname.endsWith("winudf.com")) return next;
    current = next;
  }
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "GET" && req.method !== "HEAD") return errorPage("Method not allowed.", 405);

    const params = new URL(req.url).searchParams;
    const packageName = (params.get("id") ?? "").trim();
    const type = params.get("type") === "XAPK" ? "XAPK" : "APK";
    if (!PACKAGE_RE.test(packageName) || packageName.length > 200) {
      return errorPage("That app link is not valid.", 400);
    }

    const fileUrl = await followToFile(`https://d.apkpure.com/b/${type}/${encodeURIComponent(packageName)}?version=latest`);
    if (!fileUrl) return errorPage(`No ${type} file is available for this app right now. Please try another download source.`, 404);

    const upstreamHeaders: Record<string, string> = { "User-Agent": UA };
    const range = req.headers.get("range");
    if (range && /^bytes=\d*-\d*$/.test(range)) upstreamHeaders.Range = range;

    const upstream = await fetch(fileUrl, { method: req.method, headers: upstreamHeaders });
    if (!upstream.ok) {
      await upstream.body?.cancel();
      return errorPage("The download source is not responding. Please try again in a moment.", 502);
    }

    const fileName = (fileUrl.searchParams.get("filename") ?? `${packageName}.${type.toLowerCase()}`).replace(/["\\\r\n]/g, "");
    const headers = new Headers(corsHeaders);
    headers.set("Content-Type", type === "APK" ? "application/vnd.android.package-archive" : "application/octet-stream");
    headers.set("Content-Disposition", `attachment; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`);
    headers.set("Cache-Control", "no-store");
    headers.set("Accept-Ranges", "bytes");
    for (const h of ["content-length", "content-range"]) {
      const v = upstream.headers.get(h);
      if (v) headers.set(h, v);
    }

    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (err) {
    console.error(err);
    return errorPage("Something went wrong while preparing the download. Please try again.", 500);
  }
});
