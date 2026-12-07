package modal

import (
	"encoding/json/v2"
	"errors"
	"io/fs"
	"os"
	"strings"
	"testing"
)

// fixture is a case of demo-app/tests/Fixtures/base-urls.json, which the PHP tests in
// demo-app/tests/Feature/BaseUrlFixturesTest.php and the tests of the Laravel Rust crate read as
// well.
type fixture struct {
	Name            string   `json:"name"`
	Request         string   `json:"request"`
	Inertia         bool     `json:"inertia"`
	Header          string   `json:"header"`
	Referer         string   `json:"referer"`
	Configured      string   `json:"configured"`
	Expected        expected `json:"expected"`
	KnownDifference string   `json:"knownDifference"`
}

type expected struct {
	BaseURL     *string `json:"baseUrl"`
	PreviousURL *string `json:"previousUrl"`
}

func TestBaseURLsMatchTheSharedFixtures(t *testing.T) {
	skipOutsideTheRepository(t)

	data, err := os.ReadFile("../demo-app/tests/Fixtures/base-urls.json")
	if err != nil {
		t.Fatal(err)
	}
	var fixtures []fixture
	if err := json.Unmarshal(data, &fixtures); err != nil {
		t.Fatal(err)
	}
	if len(fixtures) < 100 {
		t.Fatalf("read %d fixtures, want more than 100", len(fixtures))
	}

	differences := 0
	for _, f := range fixtures {
		t.Run(f.Name, func(t *testing.T) {
			scheme := strings.Index(f.Request, "://") + 3
			slash := strings.IndexByte(f.Request[scheme:], '/') + scheme
			root, path := f.Request[:slash], f.Request[slash:]
			path, _, _ = strings.Cut(path, "?")

			r := newRequest(root, path, f.Header, f.Referer, f.Inertia)
			got := expected{}
			if url, ok := r.resolve(f.Configured); ok {
				got.BaseURL = &url
			}
			if r.referer != "" {
				got.PreviousURL = &r.referer
			}

			if show(got.BaseURL) != show(f.Expected.BaseURL) || show(got.PreviousURL) != show(f.Expected.PreviousURL) {
				t.Errorf("got base URL %s and previous URL %s, want %s and %s",
					show(got.BaseURL), show(got.PreviousURL), show(f.Expected.BaseURL), show(f.Expected.PreviousURL))
			}
		})
		if f.KnownDifference != "" {
			differences++
		}
	}

	if differences != 3 {
		t.Errorf("found %d known differences with Laravel PHP, want 3", differences)
	}
}

// skipOutsideTheRepository skips a test of the shared fixtures in a copy of the module without
// the rest of the repository, such as the one in the module cache.
func skipOutsideTheRepository(t *testing.T) {
	if _, err := os.Stat("../demo-app"); errors.Is(err, fs.ErrNotExist) {
		t.Skip("the shared fixtures live in the repository, outside the module")
	}
}

func show(url *string) string {
	if url == nil {
		return "null"
	}

	return `"` + *url + `"`
}

func TestOriginsIgnoreCaseAndDefaultPorts(t *testing.T) {
	parse := func(root string) origin {
		o, ok := parseOrigin(root)
		if !ok {
			t.Fatalf("parseOrigin(%q) failed", root)
		}

		return o
	}

	if parse("http://LocalHost:80") != parse("http://localhost") {
		t.Error("an uppercase host with the default port differs from the plain origin")
	}
	if parse("https://example.com:443") != parse("https://example.com") {
		t.Error("the default HTTPS port changes the origin")
	}
	if parse("http://localhost:8000") == parse("http://localhost") {
		t.Error("another port is the same origin")
	}
	if parse("https://localhost") == parse("http://localhost") {
		t.Error("another scheme is the same origin")
	}
}

func TestPortsFollowTheRulesOfLaravelPHP(t *testing.T) {
	for port, want := range map[string]int64{"": noPort, "0080": 80, "+80": 80, "000": 0, "-0": 0} {
		if got, ok := parsePort(port); !ok || got != want {
			t.Errorf("parsePort(%q) = %d, %v, want %d", port, got, ok, want)
		}
	}
	for _, port := range []string{"-1", "8a", "99999999999999999999", "+"} {
		if got, ok := parsePort(port); ok {
			t.Errorf("parsePort(%q) = %d, want an invalid port", port, got)
		}
	}
}

func TestBracketsHoldAnIPLiteral(t *testing.T) {
	cases := []struct{ authority, host, port string }{
		{"[::1]:8000", "[::1]", "8000"},
		{"[::1]", "[::1]", ""},
		{"localhost:80", "localhost", "80"},
	}
	for _, c := range cases {
		if host, port, _ := splitPort(c.authority); host != c.host || port != c.port {
			t.Errorf("splitPort(%q) = %q, %q, want %q, %q", c.authority, host, port, c.host, c.port)
		}
	}

	for host, want := range map[string]bool{"[::1": false, "b@localhost": false, "loc%61lhost": true, "[v1.x]": true, "[127.0.0.1]": false} {
		if validHost(host) != want {
			t.Errorf("validHost(%q) = %v, want %v", host, !want, want)
		}
	}
}
