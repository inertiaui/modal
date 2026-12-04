<?php

declare(strict_types=1);

namespace InertiaUI\Modal;

use Illuminate\Http\Request;

/**
 * @internal
 */
class BaseUrl
{
    /**
     * Turn a URL into a path with its query string, or return null when the URL
     * comes from the browser and points to another origin.
     */
    public static function normalize(Request $request, string $url, bool $fromBrowser = true): ?string
    {
        $parts = parse_url($url);

        if ($parts === false) {
            return null;
        }

        if (isset($parts['host'])) {
            $origin = ($parts['scheme'] ?? $request->getScheme()).'://'.$parts['host'].(isset($parts['port']) ? ':'.$parts['port'] : '');

            if ($fromBrowser && ! static::sameOrigin($request, $origin)) {
                return null;
            }

            if (! static::sameOrigin($request, $origin)) {
                return $url;
            }
        } elseif ($fromBrowser && ! str_starts_with($url, '/')) {
            return null;
        }

        $path = '/'.ltrim($parts['path'] ?? '', '/');

        return $path.(isset($parts['query']) ? '?'.$parts['query'] : '');
    }

    /**
     * Determine if the URL points to the path of the current request.
     */
    public static function pointsTo(Request $request, string $url): bool
    {
        $path = rawurldecode(trim((string) parse_url($url, PHP_URL_PATH), '/'));

        return $request->is($path === '' ? '/' : $path);
    }

    /**
     * Determine if the origin matches the origin of the request.
     */
    protected static function sameOrigin(Request $request, string $origin): bool
    {
        $normalize = function (string $origin): string {
            $parts = parse_url(strtolower($origin));
            $scheme = $parts['scheme'] ?? 'http';
            $port = $parts['port'] ?? ($scheme === 'https' ? 443 : 80);

            return $scheme.'://'.($parts['host'] ?? '').':'.$port;
        };

        return $normalize($origin) === $normalize($request->getSchemeAndHttpHost());
    }
}
