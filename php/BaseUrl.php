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

        if ($uri->host() !== null && ! static::sameOrigin($request, $uri)) {
            return $fromBrowser ? null : $url;
        }

        if ($uri->host() === null && $fromBrowser && ! str_starts_with($url, '/')) {
            return null;
        }

        // Take the path and query string as given, because Uri percent-encodes
        // characters such as the brackets of query arrays, which browsers keep.
        // The URL must keep matching the page URL that Inertia stores.
        $path = '/'.ltrim((string) parse_url($url, PHP_URL_PATH), '/');
        $query = parse_url($url, PHP_URL_QUERY);

        if (! is_string($query) || $query === '') {
            return $path;
        }

        return "{$path}?{$query}";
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
        // scheme of the page, so we will give it the scheme of the request. Then a
        // URI with an empty host, such as "///users", can't be read as a URL.
        try {
            $uri = $uri->withScheme($uri->scheme() ?? $current->scheme() ?? 'http');
        } catch (UriException) {
            return false;
        }

        return $uri->scheme() === $current->scheme()
            && $uri->host() === $current->host()
            && $uri->port() === $current->port();
    }
}
