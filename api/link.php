<?php
require __DIR__ . '/_common.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') send_json(['error' => 'Method not allowed'], 405);

$body = read_json_body();
$pkg = valid_package($body['packageName'] ?? null);
$type = ($body['type'] ?? '') === 'XAPK' ? 'XAPK' : 'APK';
if (!$pkg) send_json(['error' => 'Invalid app.'], 400);

$url = find_file_url($pkg, $type, $reason);
if (!$url) send_json(['error' => "No $type file is available for this app right now. Try another download source. (code: $reason)"], 404);

$q = url_query($url);
$fileName = is_string($q['filename'] ?? null) ? $q['filename'] : null;
$version = $fileName && preg_match('/_([\d.]+[\w.-]*?)_APKPure/i', $fileName, $m) ? $m[1] : null;

send_json([
    'url' => $url,
    'fileName' => $fileName,
    'size' => ((int) ($q['full_size'] ?? 0)) ?: null,
    'version' => $version,
]);
