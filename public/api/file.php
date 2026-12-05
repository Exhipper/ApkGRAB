<?php
require __DIR__ . '/_common.php';

function error_page(string $message, int $status): void
{
    http_response_code($status);
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store');
    $safe = htmlspecialchars($message, ENT_QUOTES, 'UTF-8');
    echo '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Download unavailable</title>'
        . '<body style="font-family:system-ui;background:#020617;color:#e2e8f0;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;text-align:center">'
        . '<div><h1 style="font-size:20px">Download unavailable</h1><p style="color:#94a3b8">' . $safe . '</p>'
        . '<p><a href="javascript:history.back()" style="color:#34d399">Go back</a></p></div></body>';
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];
if ($method !== 'GET' && $method !== 'HEAD') error_page('Method not allowed.', 405);

$pkg = valid_package($_GET['id'] ?? null);
$type = ($_GET['type'] ?? '') === 'XAPK' ? 'XAPK' : 'APK';
if (!$pkg) error_page('That app link is not valid.', 400);

$fileUrl = find_file_url($pkg, $type, $reason);
if (!$fileUrl) error_page("No $type file is available for this app right now. Please try another download source. (code: $reason)", 404);

$q = url_query($fileUrl);
$fileName = is_string($q['filename'] ?? null) ? $q['filename'] : $pkg . '.' . strtolower($type);
$fileName = preg_replace('/["\\\\\r\n]/', '', $fileName);

@set_time_limit(0);
@ini_set('zlib.output_compression', 'Off');
if (function_exists('apache_setenv')) @apache_setenv('no-gzip', '1');
while (ob_get_level() > 0) ob_end_clean();

$upstreamHeaders = ['User-Agent: ' . MOBILE_UA, 'Connection: close'];
$range = $_SERVER['HTTP_RANGE'] ?? '';
if ($range !== '' && preg_match('/^bytes=\d*-\d*$/', $range)) $upstreamHeaders[] = 'Range: ' . $range;

$upstream = @fopen($fileUrl, 'rb', false, stream_context($upstreamHeaders, $method, 60));
if (!$upstream) error_page('The download source is not responding. Please try again in a moment.', 502);

[$status, $headers] = parse_response_headers(stream_get_meta_data($upstream)['wrapper_data'] ?? []);
if ($status !== 200 && $status !== 206) {
    fclose($upstream);
    error_page('The download source is not responding. Please try again in a moment.', 502);
}

http_response_code($status);
header('Content-Type: ' . ($type === 'APK' ? 'application/vnd.android.package-archive' : 'application/octet-stream'));
header('Content-Disposition: attachment; filename="' . $fileName . '"; filename*=UTF-8\'\'' . rawurlencode($fileName));
header('Cache-Control: no-store');
header('Accept-Ranges: bytes');
header('X-Accel-Buffering: no');
header('X-LiteSpeed-Cache-Control: no-cache');
if (isset($headers['content-length'])) header('Content-Length: ' . $headers['content-length']);
if (isset($headers['content-range'])) header('Content-Range: ' . $headers['content-range']);

if ($method === 'GET') {
    while (!feof($upstream) && !connection_aborted()) {
        $chunk = fread($upstream, 256 * 1024);
        if ($chunk === false) break;
        echo $chunk;
        flush();
    }
}
fclose($upstream);
