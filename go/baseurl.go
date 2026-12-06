package modal

import (
	"net/netip"
	"strconv"
	"strings"
)

// Which URL a modal renders beneath, and which URLs from the browser count.
//
// A URL from the browser counts only on the application's own origin, and only when its path has
// no backslash, which browsers read as a slash. A URL that points to the modal itself is skipped.
// The fixtures in demo-app/tests/Fixtures/base-urls.json hold Laravel PHP, Laravel Rust, and
// Laravel Go to the same answers.

// origin is the scheme, host, and port of a URL, compared the way browsers compare origins: the
// scheme and host in lowercase, and the scheme's default port left out.
type origin struct {
	scheme string
	host   string
	port   int64
}

// parseOrigin reads an origin such as "https://example.com:8443", as Request.Root returns it.
func parseOrigin(root string) (origin, bool) {
	uri, ok := parseURI(root)
	if !ok || !uri.hasAuthority || !uri.hasScheme {
		return origin{}, false
	}

	return newOrigin(uri.scheme, uri.host, uri.port), true
}

func newOrigin(scheme, host string, port int64) origin {
	scheme = asciiLower(scheme)
	if port == defaultPort(scheme) {
		port = noPort
	}

	return origin{scheme: scheme, host: asciiLower(percentDecode(host)), port: port}
}

// noPort marks a URL without a port.
const noPort = -1

// defaultPort returns the port that a URL leaves out for its scheme.
func defaultPort(scheme string) int64 {
	switch scheme {
	case "http", "ws":
		return 80
	case "https", "wss":
		return 443
	case "ftp":
		return 21
	}

	return noPort
}

// request is what a modal request tells about the page beneath the modals, taken from its
// headers before the handler runs.
type request struct {
	origin    origin
	hasOrigin bool
	path      string
	header    string
	referer   string
	inertia   bool
}

// newRequest reads a request. root is its scheme and host, path its path, still percent-encoded,
// and header the X-InertiaUI-Modal-Base-Url header. An empty header or referer means none.
func newRequest(root, path, header, referer string, inertia bool) *request {
	parsed, ok := parseOrigin(root)

	// The page beneath the modals stands in for the Referer, so back() and validation redirects
	// return there instead of to the modal URL in the address bar...
	if ok && header != "" {
		if previous, ok := normalize(parsed, header, true); ok {
			referer = root + previous
		}
	}

	return &request{
		origin:    parsed,
		hasOrigin: ok,
		path:      decodedPath(path),
		header:    header,
		referer:   referer,
		inertia:   inertia,
	}
}

// resolve returns the URL of the page beneath the modal: the page beneath the open modals, then
// the page an Inertia visit came from, then the URL the handler gave the modal.
func (r *request) resolve(configured string) (string, bool) {
	if !r.hasOrigin {
		return "", false
	}

	referer := ""
	if r.inertia {
		referer = r.referer
	}

	candidates := []struct {
		url         string
		fromBrowser bool
	}{
		{r.header, true},
		{referer, true},
		{configured, false},
	}
	for _, candidate := range candidates {
		if candidate.url == "" {
			continue
		}
		if url, ok := normalize(r.origin, candidate.url, candidate.fromBrowser); ok && !r.pointsTo(url) {
			return url, true
		}
	}

	return "", false
}

// pointsTo reports whether the URL's path is the path of this request, once both are
// percent-decoded.
func (r *request) pointsTo(url string) bool {
	uri, ok := parseURI(url)

	return ok && decodedPath(uri.path) == r.path
}

// decodedPath returns a path without its leading and trailing slashes, percent-decoded, or "/"
// for the root.
func decodedPath(path string) string {
	path = strings.Trim(path, "/")
	if path == "" {
		path = "/"
	}

	return percentDecode(path)
}

// normalize turns a URL into its path and query string. A URL from the browser must be on the
// application's origin or start with a slash, and a URL on another origin from the application
// itself stays as it is. It reports false for a URL that doesn't count.
func normalize(o origin, url string, fromBrowser bool) (string, bool) {
	// Browsers read a backslash before the query string as a slash, so a path such as
	// "/\example.com" would lead to another site...
	before, _, _ := strings.Cut(url, "?")
	before, _, _ = strings.Cut(before, "#")
	if strings.Contains(before, `\`) {
		return "", false
	}

	uri, ok := parseURI(url)
	if !ok {
		return "", false
	}

	switch {
	// Every backend treats an empty host, such as in "///example.com", as another origin...
	case uri.hasAuthority && uri.host == "":
		return "", false
	case uri.hasAuthority:
		scheme := o.scheme
		if uri.hasScheme {
			scheme = uri.scheme
		}
		if newOrigin(scheme, uri.host, uri.port) != o {
			return url, !fromBrowser
		}
	case fromBrowser && !strings.HasPrefix(url, "/"):
		return "", false
	}

	// Keep the path and query string as given, because browsers keep characters such as the
	// brackets of query arrays, and the URL must keep matching the page URL Inertia stores...
	normalized := "/" + strings.TrimLeft(uri.path, "/")
	if uri.query != "" {
		normalized += "?" + uri.query
	}

	return normalized, true
}

// uri is a URL split into the parts of RFC 3986, accepted only when it passes the checks that an
// RFC 3986 parser makes.
type uri struct {
	scheme       string
	hasScheme    bool
	host         string
	port         int64
	hasAuthority bool
	path         string
	query        string
	hasQuery     bool
}

func parseURI(url string) (uri, bool) {
	// Spaces count as %20, so only leading and trailing ones and other whitespace and control
	// characters make a URL invalid...
	if strings.Trim(url, " \t\n\r\x00\x0B") != url || strings.ContainsFunc(url, func(c rune) bool { return c < 0x20 || c == 0x7F }) {
		return uri{}, false
	}

	var u uri
	rest, _, hasFragment := strings.Cut(url, "#")
	rest, u.query, u.hasQuery = strings.Cut(rest, "?")

	if colon := strings.IndexAny(rest, ":/"); colon > 0 && rest[colon] == ':' {
		u.scheme, u.hasScheme, rest = rest[:colon], true, rest[colon+1:]
		if !validScheme(u.scheme) {
			return uri{}, false
		}
	}

	u.path = rest
	if after, ok := strings.CutPrefix(rest, "//"); ok {
		end := strings.IndexByte(after, '/')
		if end < 0 {
			end = len(after)
		}
		if u.host, u.port, ok = parseAuthority(after[:end]); !ok {
			return uri{}, false
		}
		u.hasAuthority, u.path = true, after[end:]
	}

	// Without a scheme or an authority, the first segment of the path can't hold a colon...
	if !u.hasScheme && !u.hasAuthority {
		if segment, _, _ := strings.Cut(u.path, "/"); strings.Contains(segment, ":") {
			return uri{}, false
		}
	}

	return u, u.followsSchemeRules(hasFragment)
}

func validScheme(scheme string) bool {
	for i := range len(scheme) {
		c := scheme[i]
		switch {
		case isAlpha(c):
		case i > 0 && (isDigit(c) || c == '+' || c == '-' || c == '.'):
		default:
			return false
		}
	}

	return true
}

// followsSchemeRules checks the rules that a scheme adds, such as a host for http and https.
func (u uri) followsSchemeRules(hasFragment bool) bool {
	if !u.hasScheme {
		return true
	}

	hasHost := u.hasAuthority && u.host != ""
	pathOnly := !u.hasAuthority && !u.hasQuery && !hasFragment

	switch asciiLower(u.scheme) {
	case "javascript", "data", "about":
		return pathOnly
	case "mailto":
		return !u.hasAuthority && !hasFragment && !strings.Contains(u.query, "?")
	case "http", "https":
		return hasHost
	case "ws", "wss":
		return hasHost && !hasFragment
	case "ftp", "gopher", "afp", "dict", "msrps", "msrp", "mtqp", "rsync", "ssh", "svn", "snmp":
		return hasHost && !u.hasQuery && !hasFragment
	}

	return true
}

// parseAuthority reads the host and port of an authority. Like the RFC 3986 parser of Laravel
// PHP, the user information ends at the first "@".
func parseAuthority(authority string) (host string, port int64, ok bool) {
	if _, after, found := strings.Cut(authority, "@"); found {
		authority = after
	}

	host, rawPort, hasPort := splitPort(authority)
	port = noPort
	if hasPort {
		if port, ok = parsePort(rawPort); !ok {
			return "", 0, false
		}
	}

	return host, port, validHost(host)
}

// splitPort splits host:port, where the host may be an IP literal in brackets.
func splitPort(authority string) (host, port string, hasPort bool) {
	if strings.HasPrefix(authority, "[") {
		for end := strings.LastIndexByte(authority, ']'); end >= 0; end = strings.LastIndexByte(authority[:end], ']') {
			rest := authority[end+1:]
			if rest == "" {
				return authority, "", false
			}
			if after, ok := strings.CutPrefix(rest, ":"); ok {
				return authority[:end+1], after, true
			}
		}
	}

	return strings.Cut(authority, ":")
}

// parsePort reads a port, which may be empty. Leading zeros and a leading "+" are allowed, as in
// Laravel PHP, where an empty port means none.
func parsePort(port string) (int64, bool) {
	if port == "" {
		return noPort, true
	}

	digits := strings.TrimLeft(port, "0")
	if digits == "" {
		return 0, true
	}

	negative := false
	switch digits[0] {
	case '+':
		digits = digits[1:]
	case '-':
		negative, digits = true, digits[1:]
	}
	leadingZero := len(digits) > 1 && digits[0] == '0'
	if digits == "" || leadingZero || strings.ContainsFunc(digits, func(c rune) bool { return c < '0' || c > '9' }) {
		return 0, false
	}

	n, err := strconv.ParseInt(digits, 10, 64)
	switch {
	case err != nil:
		return 0, false
	case negative && n == 0:
		return 0, true
	case negative:
		return 0, false
	}

	return n, true
}

// validHost reports whether a host is empty, an IP literal in brackets, or a registered name of
// unreserved characters, sub-delimiters, percent-encoded bytes, and international characters. A
// space counts as %20, as everywhere else in the URL.
func validHost(host string) bool {
	if literal, ok := strings.CutPrefix(host, "["); ok {
		address, ok := strings.CutSuffix(literal, "]")
		if !ok {
			return false
		}
		if ip, err := netip.ParseAddr(address); err == nil && ip.Is6() && ip.Zone() == "" {
			return true
		}

		return (strings.HasPrefix(address, "v") || strings.HasPrefix(address, "V")) && strings.Contains(address, ".")
	}

	for i := 0; i < len(host); i++ {
		c := host[i]
		switch {
		case c == '%':
			if i+2 >= len(host) || !isHex(host[i+1]) || !isHex(host[i+2]) {
				return false
			}
			i += 2
		case isAlpha(c), isDigit(c), c >= 0x80, c == ' ':
		case strings.IndexByte("-._~!$&'()*+,;=", c) >= 0:
		default:
			return false
		}
	}

	return true
}

// percentDecode decodes each %XX in s, and leaves a "%" that two hex digits don't follow as it
// is.
func percentDecode(s string) string {
	if !strings.Contains(s, "%") {
		return s
	}

	var b strings.Builder
	for i := 0; i < len(s); i++ {
		if s[i] == '%' && i+2 < len(s) && isHex(s[i+1]) && isHex(s[i+2]) {
			b.WriteByte(unhex(s[i+1])<<4 | unhex(s[i+2]))
			i += 2
			continue
		}
		b.WriteByte(s[i])
	}

	return b.String()
}

// asciiLower lowercases the ASCII letters of s, and leaves other bytes as they are, even those
// that aren't valid UTF-8, such as a percent-decoded host may hold.
func asciiLower(s string) string {
	b := []byte(s)
	for i, c := range b {
		if c >= 'A' && c <= 'Z' {
			b[i] = c + 'a' - 'A'
		}
	}

	return string(b)
}

func isAlpha(c byte) bool { return c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' }
func isDigit(c byte) bool { return c >= '0' && c <= '9' }
func isHex(c byte) bool   { return isDigit(c) || c >= 'a' && c <= 'f' || c >= 'A' && c <= 'F' }

func unhex(c byte) byte {
	switch {
	case isDigit(c):
		return c - '0'
	case c >= 'a':
		return c - 'a' + 10
	}

	return c - 'A' + 10
}
