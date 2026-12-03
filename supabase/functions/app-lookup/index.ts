import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const PACKAGE_RE = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function decodeEntities(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function meta(html: string, prop: string) {
  const re = new RegExp(`<meta[^>]+(?:property|name)="${prop}"[^>]+content="([^"]*)"`, "i");
  const m = html.match(re);
  return m ? decodeEntities(m[1]) : "";
}

function str(v: unknown) {
  return typeof v === "string" ? v : "";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

    const body = await req.json().catch(() => null);
    const packageName = str(body?.packageName).trim();
    if (!PACKAGE_RE.test(packageName) || packageName.length > 200) {
      return json({ error: "That doesn't look like a valid app link." }, 400);
    }

    const res = await fetch(
      `https://play.google.com/store/apps/details?id=${encodeURIComponent(packageName)}&hl=en&gl=US`,
      { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36", "Accept-Language": "en-US,en;q=0.9" } },
    );

    if (res.status === 404) return json({ error: "We couldn't find this app on Google Play." }, 404);
    if (!res.ok) return json({ error: "Google Play is not responding right now. Please try again." }, 502);

    const html = await res.text();

    let ld: Record<string, unknown> = {};
    const ldMatch = html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
    if (ldMatch) {
      try {
        ld = JSON.parse(ldMatch[1]);
      } catch {
        ld = {};
      }
    }

    const author = (ld.author ?? {}) as Record<string, unknown>;
    const rating = (ld.aggregateRating ?? {}) as Record<string, unknown>;
    const offers = (Array.isArray(ld.offers) ? ld.offers[0] : ld.offers ?? {}) as Record<string, unknown>;

    const title = str(ld.name) || meta(html, "og:title").replace(/ - Apps on Google Play$/, "");
    if (!title) return json({ error: "We couldn't find this app on Google Play." }, 404);

    const price = Number(str(offers.price) || "0");
    const result = {
      packageName,
      title: decodeEntities(title),
      developer: decodeEntities(str(author.name)),
      icon: str(ld.image) || meta(html, "og:image"),
      description: decodeEntities(str(ld.description) || meta(html, "description")).slice(0, 400),
      category: str(ld.applicationCategory).replace(/_/g, " ").toLowerCase(),
      rating: Number(str(rating.ratingValue) || rating.ratingValue || 0) || null,
      ratingCount: Number(str(rating.ratingCount) || rating.ratingCount || 0) || null,
      isFree: !(price > 0),
      price: price > 0 ? `${str(offers.price)} ${str(offers.priceCurrency)}`.trim() : null,
    };

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    if (result.isFree) {
      const { error } = await supabase.rpc("record_app_lookup", {
        p_package: packageName,
        p_title: result.title,
        p_developer: result.developer,
        p_icon: result.icon,
      });
      if (error) console.error("record_app_lookup failed", error.message);
    }

    return json(result);
  } catch (err) {
    console.error(err);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
});
