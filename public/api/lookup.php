<?php
require __DIR__ . '/_common.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') send_json(['error' => 'Method not allowed'], 405);

$pkg = valid_package(read_json_body()['packageName'] ?? null);
if (!$pkg) send_json(['error' => "That doesn't look like a valid app link."], 400);

[$status, , $html] = http_get(
    'https://play.google.com/store/apps/details?id=' . rawurlencode($pkg) . '&hl=en&gl=US',
    ['User-Agent: ' . DESKTOP_UA, 'Accept-Language: en-US,en;q=0.9']
);
if ($status === 404) send_json(['error' => "We couldn't find this app on Google Play."], 404);
if ($status !== 200) send_json(['error' => 'Google Play is not responding right now. Please try again.'], 502);

function decode_entities(string $s): string
{
    return html_entity_decode($s, ENT_QUOTES | ENT_HTML5, 'UTF-8');
}

function meta_tag(string $html, string $prop): string
{
    $re = '/<meta[^>]+(?:property|name)="' . preg_quote($prop, '/') . '"[^>]+content="([^"]*)"/i';
    return preg_match($re, $html, $m) ? decode_entities($m[1]) : '';
}

function s($v): string
{
    return is_string($v) ? $v : (is_numeric($v) ? (string) $v : '');
}

$ld = [];
if (preg_match('/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/', $html, $m)) {
    $ld = json_decode($m[1], true) ?: [];
}
$author = is_array($ld['author'] ?? null) ? $ld['author'] : [];
$rating = is_array($ld['aggregateRating'] ?? null) ? $ld['aggregateRating'] : [];
$offers = $ld['offers'] ?? [];
if (is_array($offers) && array_is_list($offers)) $offers = $offers[0] ?? [];
if (!is_array($offers)) $offers = [];

$title = s($ld['name'] ?? null) ?: preg_replace('/ - Apps on Google Play$/', '', meta_tag($html, 'og:title'));
if ($title === '') send_json(['error' => "We couldn't find this app on Google Play."], 404);

$price = (float) (s($offers['price'] ?? null) ?: '0');
$description = decode_entities(s($ld['description'] ?? null) ?: meta_tag($html, 'description'));

$result = [
    'packageName' => $pkg,
    'title' => decode_entities($title),
    'developer' => decode_entities(s($author['name'] ?? null)),
    'icon' => s($ld['image'] ?? null) ?: meta_tag($html, 'og:image'),
    'description' => preg_match('/^.{0,400}/su', $description, $d) ? $d[0] : '',
    'category' => strtolower(str_replace('_', ' ', s($ld['applicationCategory'] ?? null))),
    'rating' => ((float) s($rating['ratingValue'] ?? null)) ?: null,
    'ratingCount' => ((int) s($rating['ratingCount'] ?? null)) ?: null,
    'isFree' => !($price > 0),
    'price' => $price > 0 ? trim(s($offers['price']) . ' ' . s($offers['priceCurrency'] ?? null)) : null,
];

if ($result['isFree']) record_lookup($pkg, $result['title'], $result['developer'], $result['icon']);

send_json($result);
