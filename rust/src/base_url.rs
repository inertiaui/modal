//! Which URL a modal renders beneath, and which URLs from the browser count.
//!
//! A URL from the browser counts only on the application's own origin, and only when its path
//! has no backslash, which browsers read as a slash. A URL that points to the modal itself is
//! skipped. The fixtures in `demo-app/tests/Fixtures/base-urls.json` hold Laravel PHP and Laravel
//! Rust to the same answers.

use percent_encoding::percent_decode_str;

/// The scheme, host and port of a URL, compared the way browsers compare origins: the scheme
/// and host in lowercase, and the scheme's default port left out.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct Origin {
    scheme: String,
    host: Vec<u8>,
    port: Option<u64>,
}

impl Origin {
    /// Read an origin such as `https://example.com:8443`, as `Request::origin` returns it.
    pub(crate) fn parse(origin: &str) -> Option<Self> {
        let uri = Uri::parse(origin)?;
        let authority = uri.authority?;

        Some(Self::new(uri.scheme?, authority.host, authority.port))
    }

    fn new(scheme: &str, host: &str, port: Option<u64>) -> Self {
        let scheme = scheme.to_ascii_lowercase();
        let port = port.filter(|port| Some(*port) != default_port(&scheme));
        let host = percent_decode_str(host)
            .collect::<Vec<u8>>()
            .to_ascii_lowercase();

        Self { scheme, host, port }
    }
}

/// The ports that a URL leaves out for its scheme.
fn default_port(scheme: &str) -> Option<u64> {
    match scheme {
        "http" | "ws" => Some(80),
        "https" | "wss" => Some(443),
        "ftp" => Some(21),
        _ => None,
    }
}

/// What a modal request tells about the page beneath the modals, taken from its headers before
/// the handler runs.
#[derive(Debug, Clone)]
pub(crate) struct ModalRequest {
    origin: Option<Origin>,
    path: Vec<u8>,
    header: Option<String>,
    referer: Option<String>,
    inertia: bool,
}

impl ModalRequest {
    /// `origin` is the request's `scheme://host[:port]` and `path` its path, still percent-encoded.
    /// `header` is the `X-InertiaUI-Modal-Base-Url` header.
    pub(crate) fn new(
        origin: &str,
        path: &str,
        header: Option<String>,
        referer: Option<String>,
        inertia: bool,
    ) -> Self {
        let parsed = Origin::parse(origin);
        let previous = parsed.as_ref().and_then(|parsed| {
            header
                .as_deref()
                .filter(|header| !header.is_empty())
                .and_then(|header| normalize(parsed, header, true))
                .map(|path| format!("{origin}{path}"))
        });

        Self {
            origin: parsed,
            path: decoded_path(path),
            header,
            // The page beneath the modals stands in for the Referer, so `Redirect::back()` and
            // validation redirects return there instead of to the modal URL in the address bar...
            referer: previous.or(referer),
            inertia,
        }
    }

    /// The Referer that the rest of the application reads.
    pub(crate) fn referer(&self) -> Option<&str> {
        self.referer.as_deref()
    }

    /// The URL of the page beneath the modal: the page beneath the open modals, then the page an
    /// Inertia visit came from, then the URL the handler gave the modal.
    pub(crate) fn resolve(&self, configured: Option<&str>) -> Option<String> {
        let origin = self.origin.as_ref()?;
        let referer = self.inertia.then_some(self.referer.as_deref()).flatten();

        [
            (self.header.as_deref(), true),
            (referer, true),
            (configured, false),
        ]
        .into_iter()
        .find_map(|(url, from_browser)| {
            let url = url.filter(|url| !url.is_empty())?;

            normalize(origin, url, from_browser).filter(|url| !self.points_to(url))
        })
    }

    /// Whether the URL's path is the path of this request, once both are percent-decoded.
    fn points_to(&self, url: &str) -> bool {
        Uri::parse(url).is_some_and(|uri| decoded_path(uri.path) == self.path)
    }
}

/// A path without its leading and trailing slashes, percent-decoded, or `/` for the root.
fn decoded_path(path: &str) -> Vec<u8> {
    let path = path.trim_matches('/');
    let path = if path.is_empty() { "/" } else { path };

    percent_decode_str(path).collect()
}

/// Turn a URL into its path and query string. A URL from the browser must be on the
/// application's origin or start with a slash, and a URL on another origin from the application
/// itself stays as it is. Returns `None` for a URL that doesn't count.
pub(crate) fn normalize(origin: &Origin, url: &str, from_browser: bool) -> Option<String> {
    // Browsers read a backslash before the query string as a slash, so a path such as
    // "/\example.com" would lead to another site...
    if url
        .split(['?', '#'])
        .next()
        .unwrap_or_default()
        .contains('\\')
    {
        return None;
    }

    let uri = Uri::parse(url)?;

    match &uri.authority {
        // Both backends treat an empty host, such as in `///example.com`, as another origin...
        Some(authority) if authority.host.is_empty() => return None,
        Some(authority) => {
            let scheme = uri.scheme.unwrap_or(&origin.scheme);

            if Origin::new(scheme, authority.host, authority.port) != *origin {
                return (!from_browser).then(|| url.to_owned());
            }
        }
        None if from_browser && !url.starts_with('/') => return None,
        None => {}
    }

    // Keep the path and query string as given, because browsers keep characters such as the
    // brackets of query arrays, and the URL must keep matching the page URL Inertia stores...
    let mut normalized = format!("/{}", uri.path.trim_start_matches('/'));
    if let Some(query) = uri.query.filter(|query| !query.is_empty()) {
        normalized.push('?');
        normalized.push_str(query);
    }

    Some(normalized)
}

/// A URL split into the parts of RFC 3986, with the checks that an RFC 3986 parser makes before
/// it accepts a URL.
#[derive(Debug)]
struct Uri<'a> {
    scheme: Option<&'a str>,
    authority: Option<Authority<'a>>,
    path: &'a str,
    query: Option<&'a str>,
}

#[derive(Debug)]
struct Authority<'a> {
    host: &'a str,
    port: Option<u64>,
}

impl<'a> Uri<'a> {
    fn parse(url: &'a str) -> Option<Self> {
        // Spaces count as `%20`, so only leading and trailing ones and other whitespace and
        // control characters make a URL invalid...
        if url.trim_matches([' ', '\t', '\n', '\r', '\0', '\x0B']) != url
            || url.bytes().any(|byte| byte < 0x20 || byte == 0x7F)
        {
            return None;
        }

        let (rest, fragment) = match url.split_once('#') {
            Some((rest, fragment)) => (rest, Some(fragment)),
            None => (url, None),
        };
        let (rest, query) = match rest.split_once('?') {
            Some((rest, query)) => (rest, Some(query)),
            None => (rest, None),
        };

        let (scheme, rest) = match rest.find([':', '/']) {
            Some(colon) if colon > 0 && rest.as_bytes()[colon] == b':' => {
                (Some(&rest[..colon]), &rest[colon + 1..])
            }
            _ => (None, rest),
        };
        if let Some(scheme) = scheme {
            let mut chars = scheme.chars();
            let valid = chars
                .next()
                .is_some_and(|first| first.is_ascii_alphabetic())
                && chars.all(|c| c.is_ascii_alphanumeric() || matches!(c, '+' | '-' | '.'));
            if !valid {
                return None;
            }
        }

        let (authority, path) = match rest.strip_prefix("//") {
            Some(rest) => {
                let end = rest.find('/').unwrap_or(rest.len());
                (Some(Authority::parse(&rest[..end])?), &rest[end..])
            }
            None => (None, rest),
        };

        // Without a scheme or an authority, the first segment of the path can't hold a colon...
        if scheme.is_none()
            && authority.is_none()
            && path.split('/').next().unwrap_or_default().contains(':')
        {
            return None;
        }

        let uri = Self {
            scheme,
            authority,
            path,
            query,
        };

        uri.follows_scheme_rules(fragment.is_some()).then_some(uri)
    }

    /// The rules that a scheme adds, such as a host for `http` and `https`.
    fn follows_scheme_rules(&self, has_fragment: bool) -> bool {
        let Some(scheme) = self.scheme else {
            return true;
        };
        let has_host = self
            .authority
            .as_ref()
            .is_some_and(|authority| !authority.host.is_empty());

        let path_only = self.authority.is_none() && self.query.is_none() && !has_fragment;

        match scheme.to_ascii_lowercase().as_str() {
            "javascript" | "data" | "about" => path_only,
            "mailto" => {
                self.authority.is_none()
                    && !has_fragment
                    && !self.query.is_some_and(|query| query.contains('?'))
            }
            "http" | "https" => has_host,
            "ws" | "wss" => has_host && !has_fragment,
            "ftp" | "gopher" | "afp" | "dict" | "msrps" | "msrp" | "mtqp" | "rsync" | "ssh"
            | "svn" | "snmp" => has_host && self.query.is_none() && !has_fragment,
            _ => true,
        }
    }
}

impl<'a> Authority<'a> {
    fn parse(authority: &'a str) -> Option<Self> {
        // Like the RFC 3986 parser of Laravel PHP, the user information ends at the first `@`...
        let host_and_port = authority
            .split_once('@')
            .map_or(authority, |(_, host)| host);

        let (host, port) = split_port(host_and_port);
        let port = match port {
            Some(port) => parse_port(port)?,
            None => None,
        };

        valid_host(host).then_some(Self { host, port })
    }
}

/// Split `host:port`, where the host may be an IP literal in brackets.
fn split_port(authority: &str) -> (&str, Option<&str>) {
    if authority.starts_with('[') {
        let literal = authority
            .match_indices(']')
            .rev()
            .map(|(end, _)| end + 1)
            .find(|&end| authority[end..].is_empty() || authority[end..].starts_with(':'));

        if let Some(end) = literal {
            return (&authority[..end], authority[end..].strip_prefix(':'));
        }
    }

    match authority.split_once(':') {
        Some((host, port)) => (host, Some(port)),
        None => (authority, None),
    }
}

/// Read a port, which may be empty. Leading zeros and a leading `+` are allowed, as in Laravel
/// PHP, where an empty port means none.
fn parse_port(port: &str) -> Option<Option<u64>> {
    if port.is_empty() {
        return Some(None);
    }

    let digits = port.trim_start_matches('0');
    if digits.is_empty() {
        return Some(Some(0));
    }

    let (negative, digits) = match digits.as_bytes()[0] {
        b'+' => (false, &digits[1..]),
        b'-' => (true, &digits[1..]),
        _ => (false, digits),
    };
    let leading_zero = digits.len() > 1 && digits.starts_with('0');
    if digits.is_empty() || leading_zero || !digits.bytes().all(|byte| byte.is_ascii_digit()) {
        return None;
    }

    let port = digits.parse::<i64>().ok()?;
    match (negative, port) {
        (true, 0) => Some(Some(0)),
        (true, _) => None,
        (false, port) => u64::try_from(port).ok().map(Some),
    }
}

/// Whether a host is empty, an IP literal in brackets, or a registered name of unreserved
/// characters, sub-delimiters, percent-encoded bytes and international characters. A space
/// counts as `%20`, as everywhere else in the URL.
fn valid_host(host: &str) -> bool {
    if let Some(literal) = host.strip_prefix('[') {
        return literal.strip_suffix(']').is_some_and(|address| {
            address.parse::<std::net::Ipv6Addr>().is_ok()
                || address.starts_with(['v', 'V']) && address.contains('.')
        });
    }

    let bytes = host.as_bytes();
    let mut index = 0;
    while index < bytes.len() {
        match bytes[index] {
            b'%' => {
                let encoded = bytes.get(index + 1..index + 3);
                if !encoded.is_some_and(|pair| pair.iter().all(u8::is_ascii_hexdigit)) {
                    return false;
                }
                index += 3;
                continue;
            }
            byte if byte.is_ascii_alphanumeric() || byte >= 0x80 || byte == b' ' => {}
            b'-' | b'.' | b'_' | b'~' | b'!' | b'$' | b'&' | b'\'' | b'(' | b')' | b'*' | b'+'
            | b',' | b';' | b'=' => {}
            _ => return false,
        }
        index += 1;
    }

    true
}

#[cfg(test)]
mod tests {
    use serde::Deserialize;

    use super::*;

    fn origin(url: &str) -> Origin {
        Origin::parse(url).unwrap()
    }

    #[derive(Debug, Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct Fixture {
        name: String,
        request: String,
        inertia: bool,
        header: Option<String>,
        referer: Option<String>,
        configured: Option<String>,
        expected: Expected,
        known_difference: Option<String>,
    }

    #[derive(Debug, PartialEq, Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct Expected {
        base_url: Option<String>,
        previous_url: Option<String>,
    }

    /// The base URLs that the PHP tests in `demo-app/tests/Feature/BaseUrlFixturesTest.php`
    /// check as well.
    #[test]
    fn base_urls_match_the_shared_fixtures() {
        let fixtures: Vec<Fixture> =
            serde_json::from_str(include_str!("../../demo-app/tests/Fixtures/base-urls.json"))
                .unwrap();
        assert!(fixtures.len() > 100);

        let mut differences = 0;
        for fixture in fixtures {
            let scheme = fixture.request.find("://").unwrap() + 3;
            let path = fixture.request[scheme..].find('/').unwrap() + scheme;
            let (origin, path) = fixture.request.split_at(path);
            let path = path.split('?').next().unwrap();

            let request = ModalRequest::new(
                origin,
                path,
                fixture.header,
                fixture.referer,
                fixture.inertia,
            );
            let actual = Expected {
                base_url: request.resolve(fixture.configured.as_deref()),
                previous_url: request.referer().map(str::to_owned),
            };

            assert_eq!(actual, fixture.expected, "{}", fixture.name);
            differences += usize::from(fixture.known_difference.is_some());
        }

        assert_eq!(differences, 3, "the known differences with Laravel PHP");
    }

    #[test]
    fn origins_ignore_case_and_default_ports() {
        assert_eq!(origin("http://LocalHost:80"), origin("http://localhost"));
        assert_eq!(
            origin("https://example.com:443"),
            origin("https://example.com")
        );
        assert_ne!(origin("http://localhost:8000"), origin("http://localhost"));
        assert_ne!(origin("https://localhost"), origin("http://localhost"));
    }

    #[test]
    fn ports_follow_the_rules_of_laravel_php() {
        assert_eq!(parse_port(""), Some(None));
        assert_eq!(parse_port("0080"), Some(Some(80)));
        assert_eq!(parse_port("+80"), Some(Some(80)));
        assert_eq!(parse_port("000"), Some(Some(0)));
        assert_eq!(parse_port("-1"), None);
        assert_eq!(parse_port("8a"), None);
        assert_eq!(parse_port("99999999999999999999"), None);
    }

    #[test]
    fn brackets_hold_an_ip_literal() {
        assert_eq!(split_port("[::1]:8000"), ("[::1]", Some("8000")));
        assert_eq!(split_port("[::1]"), ("[::1]", None));
        assert_eq!(split_port("localhost:80"), ("localhost", Some("80")));
        assert!(!valid_host("[::1"));
        assert!(!valid_host("b@localhost"));
        assert!(valid_host("loc%61lhost"));
    }
}
