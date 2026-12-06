package modal

import (
	"context"

	laravel "go.laravel.com"
	"go.laravel.com/web"
)

// requestKey is the context key of the modal [request].
type requestKey struct{}

// Middleware reads what a request tells about the page beneath the open modals, for [Render] and
// for redirects back.
//
// Requests made while modals are open carry the URL of the page beneath them. Middleware points
// the request's Referer header at that page before the handler runs, so web.Back and validation
// redirects return to it instead of to the modal URL in the address bar. A URL on another origin
// is ignored.
//
// [New] appends Middleware to the web group. An application that doesn't install the package
// appends it there itself:
//
//	m.Web.Append(modal.Middleware{})
type Middleware struct{}

// Handle points the request's Referer header at the page beneath the open modals, and runs next
// with the request's modal state.
func (Middleware) Handle(r *web.Request, next web.Next) *web.Response {
	referer := r.Header.Get("Referer")
	modal := newRequest(r.Root(), r.URL.EscapedPath(), r.Header.Get(HeaderBaseURL), referer, r.Header.Get("X-Inertia") != "")
	if modal.referer != referer {
		r.Header.Set("Referer", modal.referer)
	}

	return next(r.WithContext(context.WithValue(r.Context(), requestKey{}, modal)))
}

// Package installs Inertia Modal in an application. Create it with [New].
type Package struct{}

// New returns the package, which applications list in the Packages of laravel.Options:
//
//	Packages: []laravel.Package{modal.New()},
func New() *Package {
	return &Package{}
}

// Register appends [Middleware] to the web group.
func (*Package) Register(app *laravel.Registrar) error {
	app.Middleware(func(m *laravel.Middleware) {
		m.Web.Append(Middleware{})
	})

	return nil
}
