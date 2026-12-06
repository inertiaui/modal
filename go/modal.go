// Package modal is Inertia Modal for Laravel Go: it opens any route of a Laravel Go application in
// a modal or slideover, with the same Vue and React components as Inertia Modal for Laravel PHP
// and Laravel Rust.
//
// Return [Render] from a handler instead of inertia.Render. On a direct visit to the modal URL,
// such as a refresh or a bookmark, the frontend renders the modal at once and loads the page at
// its [BaseRoute] or [BaseURL] beneath it:
//
//	func Create(r *web.Request) *web.Response {
//		return modal.Render("Users/Create", inertia.Props{"roles": roles}, modal.BaseRoute("users.index"))
//	}
//
// Install the package with [New] in the Packages of laravel.Options. It adds [Middleware] to the
// web group, which points web.Back and validation redirects at the page beneath the open modals.
// To close modals from the server, call [Close] before you return a redirect.
package modal

import (
	"context"
	"errors"

	"go.laravel.com/inertia"
	"go.laravel.com/urls"
	"go.laravel.com/web"
)

const (
	// HeaderModal is the header the frontend sends with the ID of the modal it is opening.
	HeaderModal = "X-InertiaUI-Modal"
	// HeaderBaseURL is the header the frontend sends with the URL of the page beneath the open
	// modals.
	HeaderBaseURL = "X-InertiaUI-Modal-Base-Url"
	// Prop is the prop that tells the frontend the page is a modal.
	Prop = "_inertiaui_modal"
)

// An Option changes how [Render] renders a modal, such as [BaseRoute].
type Option func(m *page)

// page is what the modal prop says about the page beneath the modal.
type page struct {
	baseURL   string
	baseRoute string
	params    []any
	replace   bool
}

// BaseURL sets the URL of the page to render beneath the modal on a direct visit.
//
// A modal opened from a page stays on top of that page. The base URL only counts when neither the
// open modals nor an Inertia visit tell which page the modal opened from. A URL on the
// application's origin becomes a path, and a URL on another origin stays as it is.
func BaseURL(url string) Option {
	return func(m *page) {
		m.baseURL, m.baseRoute, m.params = url, "", nil
	}
}

// BaseRoute sets the URL of the page to render beneath the modal on a direct visit, using a named
// route, with parameters as urls.Route takes them:
//
//	modal.BaseRoute("users.show", "user", user.ID)
//
// When the URL can't be built, such as for a route name that doesn't exist, the response fails
// with that error instead, as with web.RedirectRoute.
func BaseRoute(name string, params ...any) Option {
	return func(m *page) {
		m.baseURL, m.baseRoute, m.params = "", name, params
	}
}

// Replace sets whether the modal replaces the modal it is opened from, instead of stacking on top
// of it. Without an argument, it does:
//
//	modal.Render("Onboarding/StepTwo", nil, modal.Replace())
//
// Pass a condition to decide per request, as in modal.Replace(step > 1).
func Replace(enabled ...bool) Option {
	return func(m *page) {
		m.replace = len(enabled) == 0 || enabled[0]
	}
}

// Render returns a response for the given Inertia page component, such as "Users/Edit", rendered
// as a modal, with props as inertia.Render takes them.
//
// The response is a regular Inertia page with an _inertiaui_modal prop, which tells the frontend
// to open the page in a modal. On a direct visit, such as a refresh or a bookmark, the frontend
// renders the modal at once and loads the page at the [BaseRoute] or [BaseURL] beneath it.
//
// The modal reads the request through [Middleware], which [New] adds to the web group. On a
// route without it, the response fails with a 500 error.
func Render(component string, props inertia.Props, options ...Option) *web.Response {
	m := &page{}
	for _, option := range options {
		option(m)
	}

	return inertia.Render(component, props, inertia.Props{Prop: inertia.Func(m.resolve)})
}

// errNoMiddleware is the error of a modal on a route without [Middleware].
var errNoMiddleware = errors.New("modal.Render: the route has no modal.Middleware: install modal.New() in the Packages of laravel.Options, which adds it to the web group")

// modalProp is the value of the modal prop.
type modalProp struct {
	BaseURL *string `json:"baseUrl"`
	Replace bool    `json:"replace"`
}

// resolve returns the modal prop once the page renders, when the request is known.
func (m *page) resolve(ctx context.Context) (any, error) {
	r, ok := ctx.Value(requestKey{}).(*request)
	if !ok {
		return nil, errNoMiddleware
	}

	configured := m.baseURL
	if m.baseRoute != "" {
		url, err := urls.Route(ctx, m.baseRoute, m.params...)
		if err != nil {
			return nil, err
		}
		configured = url
	}

	prop := modalProp{Replace: m.replace}
	if url, ok := r.resolve(configured); ok {
		prop.BaseURL = &url
	}

	return prop, nil
}
