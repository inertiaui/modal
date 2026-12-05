<?php

namespace InertiaUI\Modal;

use Illuminate\Http\Request;
use Illuminate\Support\Uri;
use League\Uri\Contracts\UriException;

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
        // Browsers read a backslash before the query string as a slash, so a
        // path such as "/\example.com" would lead to another site.
        if (preg_match('/^[^?#]*\\\\/', $url)) {
            return null;
        }

        try {
            $uri = Uri::of($url);
        } catch (UriException) {
            return null;
        }

        if ($uri->host() !== null) {
            if (! static::sameOrigin($request, $uri)) {
                return $fromBrowser ? null : $url;
            }
        } elseif ($fromBrowser && ! str_starts_with($url, '/')) {
            return null;
        }

        // Take the path and query string as given, because Uri percent-encodes
        // characters such as the brackets of query arrays, which browsers keep.
        // The URL must keep matching the page URL that Inertia stores.
        $path = '/'.ltrim((string) parse_url($url, PHP_URL_PATH), '/');
        $query = parse_url($url, PHP_URL_QUERY);

        return $path.(is_string($query) && $query !== '' ? '?'.$query : '');
    }

    /**
     * Determine if the URL points to the path of the current request.
     */
    public static function pointsTo(Request $request, string $url): bool
    {
        return rawurldecode(Uri::of($url)->path()) === $request->decodedPath();
    }

    /**
     * Determine if the URI has the same origin as the request.
     */
    protected static function sameOrigin(Request $request, Uri $uri): bool
    {
        $current = Uri::of($request->getSchemeAndHttpHost());

        // A URI without a scheme, such as "//example.com/users", is relative to the
        // scheme of the page, so we will give it the scheme of the request.
        $uri = $uri->withScheme($uri->scheme() ?? $current->scheme() ?? 'http');

        return [$uri->scheme(), $uri->host(), $uri->port()] === [$current->scheme(), $current->host(), $current->port()];
    }
}
