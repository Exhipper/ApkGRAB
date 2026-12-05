<?php

const PACKAGE_RE = '/^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/';
const ALLOWED_FILE_HOSTS = ['winudf.com', 'apkpure.com', 'apkpure.net'];
const MOBILE_UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36';
const DESKTOP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const RECENT_LIMIT = 300;

function send_json($body, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function read_json_body(): array
{
    $data = json_decode(file_get_contents('php://input') ?: '', true);
    return is_array($data) ? $data : [];
}

function valid_package($value): ?string
{
    if (!is_string($value)) return null;
    $value = trim($value);
    return strlen($value) <= 200 && preg_match(PACKAGE_RE, $value) ? $value : null;
}

function is_allowed_host(string $host): bool
{
    foreach (ALLOWED_FILE_HOSTS as $h) {
        if ($host === $h || str_ends_with($host, '.' . $h)) return true;
    }
    return false;
}

function stream_context(array $headers, string $method = 'GET', int $timeout = 20)
{
    return stream_context_create([
        'http' => [
            'method' => $method,
            'header' => implode("\r\n", $headers),
            'follow_location' => 0,
            'ignore_errors' => true,
            'timeout' => $timeout,
            'protocol_version' => 1.1,
        ],
    ]);
}

/** Splits PHP's raw response header lines into [status, headers(lowercase => value)]. */
function parse_response_headers(array $lines): array
{
    $status = 0;
    $headers = [];
    foreach ($lines as $line) {
        if (preg_match('#^HTTP/\S+\s+(\d{3})#', $line, $m)) {
            $status = (int) $m[1];
            $headers = [];
            continue;
        }
        $parts = explode(':', $line, 2);
        if (count($parts) === 2) $headers[strtolower(trim($parts[0]))] = trim($parts[1]);
    }
    return [$status, $headers];
}

/** Returns [status, headers, body]. Never follows redirects. Prefers curl when the host has it. */
function http_get(string $url, array $headers = [], bool $withBody = true): array
{
    if (function_exists('curl_init')) {
        $result = curl_get($url, $headers, $withBody);
        if ($result[0] !== 0) return $result;
    }
    $headers[] = 'Connection: close';
    $fp = @fopen($url, 'rb', false, stream_context($headers));
    if (!$fp) return [0, [], ''];
    [$status, $respHeaders] = parse_response_headers(stream_get_meta_data($fp)['wrapper_data'] ?? []);
    $body = $withBody ? (stream_get_contents($fp) ?: '') : '';
    fclose($fp);
    if (str_contains($respHeaders['content-encoding'] ?? '', 'gzip')) $body = @gzdecode($body) ?: '';
    return [$status, $respHeaders, $body];
}

function curl_get(string $url, array $headers, bool $withBody): array
{
    $lines = [];
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 20,
        CURLOPT_ENCODING => '',
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_HEADERFUNCTION => function ($ch, $line) use (&$lines) {
            $lines[] = trim($line);
            return strlen($line);
        },
    ]);
    if (!$withBody) {
        curl_setopt($ch, CURLOPT_WRITEFUNCTION, fn($ch, $chunk) => -1);
    }
    $body = curl_exec($ch);
    curl_close($ch);
    [$status, $respHeaders] = parse_response_headers($lines);
    return [$status, $respHeaders, $withBody && is_string($body) ? $body : ''];
}

function resolve_url(string $location, string $base): ?string
{
    if (preg_match('#^https?://#i', $location)) return $location;
    $b = parse_url($base);
    if (!$b || empty($b['host'])) return null;
    if (str_starts_with($location, '//')) return 'https:' . $location;
    if (str_starts_with($location, '/')) return 'https://' . $b['host'] . $location;
    return null;
}

const APKPURE_HOSTS = ['d.apkpure.com', 'd.apkpure.net'];

function browser_headers(): array
{
    return [
        'User-Agent: ' . MOBILE_UA,
        'Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language: en-US,en;q=0.9',
        'Referer: https://apkpure.com/',
    ];
}

/**
 * Follows APKPure's redirects until it reaches the actual file on winudf.com.
 * $reason receives a short code describing the last failure, shown to users for troubleshooting.
 */
function find_file_url(string $pkg, string $type, ?string &$reason = null): ?string
{
    $reason = 'unknown';
    foreach (APKPURE_HOSTS as $host) {
        $current = 'https://' . $host . '/b/' . $type . '/' . rawurlencode($pkg) . '?version=latest';
        for ($i = 0; $i < 5; $i++) {
            [$status, $headers] = http_get($current, browser_headers(), false);
            $location = $headers['location'] ?? '';
            if ($status < 300 || $status >= 400 || $location === '') {
                $reason = $status === 0 ? 'no-connection' : 'status-' . $status;
                break;
            }
            $next = resolve_url($location, $current);
            $parts = $next ? parse_url($next) : null;
            if (!$parts || ($parts['scheme'] ?? '') !== 'https' || !is_allowed_host($parts['host'] ?? '')) {
                $reason = 'bad-redirect';
                break;
            }
            if (str_ends_with($parts['host'], 'winudf.com')) return $next;
            $current = $next;
        }
    }
    return null;
}

function url_query(string $url): array
{
    parse_str(parse_url($url, PHP_URL_QUERY) ?? '', $q);
    return $q;
}

function data_file(): string
{
    $outside = dirname($_SERVER['DOCUMENT_ROOT'] ?? '') . '/apkgrab-data';
    if (is_dir($outside) || @mkdir($outside, 0755, true)) return $outside . '/recent.json';
    $inside = __DIR__ . '/data';
    if (!is_dir($inside) && @mkdir($inside, 0755, true)) @file_put_contents($inside . '/.htaccess', "Require all denied\n");
    return $inside . '/recent.json';
}

function load_recent($fp): array
{
    rewind($fp);
    $list = json_decode(stream_get_contents($fp) ?: '[]', true);
    return is_array($list) ? $list : [];
}

function record_lookup(string $pkg, string $title, string $developer, string $icon): void
{
    $fp = @fopen(data_file(), 'c+');
    if (!$fp) return;
    if (flock($fp, LOCK_EX)) {
        $list = load_recent($fp);
        $count = (int) ($list[$pkg]['lookup_count'] ?? 0) + 1;
        unset($list[$pkg]);
        $list = [$pkg => [
            'package_name' => $pkg,
            'title' => $title,
            'developer' => $developer,
            'icon_url' => $icon,
            'lookup_count' => $count,
        ]] + $list;
        $list = array_slice($list, 0, RECENT_LIMIT, true);
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($list, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
        fflush($fp);
        flock($fp, LOCK_UN);
    }
    fclose($fp);
}

function recent_lookups(int $limit): array
{
    $path = data_file();
    if (!is_file($path)) return [];
    $fp = @fopen($path, 'r');
    if (!$fp) return [];
    flock($fp, LOCK_SH);
    $list = load_recent($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    return array_slice(array_values($list), 0, $limit);
}
