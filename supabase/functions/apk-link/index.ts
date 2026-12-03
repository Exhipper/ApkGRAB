const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const PACKAGE_RE = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/;
const ALLOWED_FILE_HOSTS = ["winudf.com", "apkpure.com", "apkpure.net"];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function isAllowedHost(host: string) {
  return ALLOWED_FILE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

    const body = await req.json().catch(() => null);
    const packageName = typeof body?.packageName === "string" ? body.packageName.trim() : "";
    const type = body?.type === "XAPK" ? "XAPK" : "APK";
    if (!PACKAGE_RE.test(packageName) || packageName.length > 200) {
      return json({ error: "Invalid app." }, 400);
    }

    const res = await fetch(
      `https://d.apkpure.com/b/${type}/${encodeURIComponent(packageName)}?version=latest`,
      {
        redirect: "manual",
        headers: {
          "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
        },
      },
    );
    await res.body?.cancel();

    const location = res.headers.get("location");
    if (res.status < 300 || res.status >= 400 || !location) {
      return json({ error: `No ${type} file is available for this app right now. Try another download source.` }, 404);
    }

    const fileUrl = new URL(location, "https://d.apkpure.com");
    if (fileUrl.protocol !== "https:" || !isAllowedHost(fileUrl.hostname)) {
      return json({ error: "The download source returned an unexpected link." }, 502);
    }

    const size = Number(fileUrl.searchParams.get("full_size") ?? "0") || null;
    const fileName = fileUrl.searchParams.get("filename") ?? null;
    const versionMatch = fileName?.match(/_([\d.]+[\w.-]*?)_APKPure/i);

    return json({
      url: fileUrl.toString(),
      fileName,
      size,
      version: versionMatch ? versionMatch[1] : null,
    });
  } catch (err) {
    console.error(err);
    return json({ error: "Couldn't prepare the download. Please try again." }, 500);
  }
});
