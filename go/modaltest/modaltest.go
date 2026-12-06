// Package modaltest asserts that the responses of Laravel Go tests are Inertia Modal pages:
//
//	res := client.Get("/users/1/edit")
//
//	modaltest.AssertModal(t, res, "Users/Edit")
//	modaltest.AssertBaseURL(t, res, "/users")
package modaltest

import (
	"testing"

	modal "github.com/inertiaui/modal/go"
	"go.laravel.com/webtest"
)

// AssertModal fails the test unless res is an Inertia page for component, rendered as a modal
// with modal.Render, and returns res for chaining.
func AssertModal(t testing.TB, res *webtest.Response, component string) *webtest.Response {
	t.Helper()

	return res.AssertInertia(component).AssertInertiaMatches(func(props *webtest.JSON) {
		props.Has(modal.Prop)
	})
}

// AssertBaseURL fails the test unless res is a modal with the given base URL, and returns res for
// chaining. Pass an empty URL for a modal without one.
//
// A test request is a direct visit, so the base URL is the one from modal.BaseRoute or
// modal.BaseURL. For a URL on the application's own origin, the modal holds the path with its
// query string.
func AssertBaseURL(t testing.TB, res *webtest.Response, url string) *webtest.Response {
	t.Helper()

	var want any
	if url != "" {
		want = url
	}

	return res.AssertProp(modal.Prop+".baseUrl", want)
}
