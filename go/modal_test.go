package modal_test

import (
	"net/http"
	"net/url"
	"testing"
	"testing/fstest"

	laravel "go.laravel.com"
	"go.laravel.com/config"
	"go.laravel.com/inertia"
	"go.laravel.com/laraveltest"
	"go.laravel.com/routing"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	modal "github.com/inertiaui/modal/go"
	"github.com/inertiaui/modal/go/modaltest"
)

// The requests of demo-app/tests/Feature/ModalTest.php, against an application with the package.
// The test client sends its requests to http://example.com.

var views = fstest.MapFS{
	"app.html": {Data: []byte(`<!doctype html><html><head>{{.Head}}</head><body>{{.Body}}</body></html>`)},
}

type updateUser struct {
	Name  string `json:"name"`
	Email string `json:"email"`
}

func (f *updateUser) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required),
		rule.Field(&f.Email, rule.Required, rule.Email),
	)
}

func routes(route *routing.Router, _ *config.Config) {
	route.Get("/users", func(r *web.Request) *web.Response {
		return inertia.Render("Users")
	}).Name("users.index")
	route.Get("/users/{user}", func(r *web.Request) *web.Response {
		return inertia.Render("ShowUser", inertia.Props{"user": map[string]any{"id": r.PathValue("user")}})
	}).Name("users.show")
	route.Get("/users/{user}/edit", func(r *web.Request) *web.Response {
		id, _ := r.PathInt("user")

		return modal.Render("EditUser", inertia.Props{
			"user":  map[string]any{"id": id},
			"roles": map[string]string{"1": "Admin", "2": "Editor"},
		}, modal.BaseRoute("users.index"))
	})
	route.Put("/users/{user}", func(r *web.Request) *web.Response {
		if _, err := r.Validate[updateUser](); err != nil {
			return web.Fail(err)
		}

		return web.Back().With("message", "User updated successfully!")
	})
	route.Get("/roles/create", func(r *web.Request) *web.Response {
		return modal.Render("CreateRole", inertia.Props{"name": "Test Name"})
	})
	route.Get("/tests/replace-modal", func(r *web.Request) *web.Response {
		return modal.Render("EditUser", nil, modal.Replace())
	})
	route.Get("/tests/replace-modal-unless", func(r *web.Request) *web.Response {
		return modal.Render("EditUser", nil, modal.Replace(false))
	})
	route.Get("/tests/show-modal", func(r *web.Request) *web.Response {
		return modal.Render("ShowUser", nil, modal.BaseRoute("users.show", "user", 5))
	})
	route.Get("/tests/missing-route-modal", func(r *web.Request) *web.Response {
		return modal.Render("ShowUser", nil, modal.BaseRoute("users.missing"))
	})
	route.Get("/tests/url-modal", func(r *web.Request) *web.Response {
		return modal.Render("ShowUser", nil, modal.BaseURL("http://example.com/users?page=3#top"))
	})
	route.Get("/tests/referer", func(r *web.Request) *web.Response {
		return web.Text(r.Header.Get("Referer"))
	})
	route.Put("/tests/back-to-roles", func(r *web.Request) *web.Response {
		return web.Back().WithFragment("roles")
	})
	route.Put("/tests/back-to-tab", func(r *web.Request) *web.Response {
		return web.Back().WithQuery(url.Values{"tab": {"roles"}})
	})
	route.Post("/tests/close-modal", func(r *web.Request) *web.Response {
		modal.Close(r)
		return web.Back()
	})
	route.Post("/tests/close-all-modals", func(r *web.Request) *web.Response {
		modal.CloseAll(r)
		return web.Back()
	})
	route.Post("/tests/close-levels", func(r *web.Request) *web.Response {
		modal.CloseLevelsWith(r, 2, map[string]int{"id": 5})
		return web.Back()
	})
	route.Post("/tests/close-all-with-result", func(r *web.Request) *web.Response {
		modal.CloseAllWith(r, "done")
		return web.Back()
	})
	route.Post("/tests/close-with-struct", func(r *web.Request) *web.Response {
		modal.CloseWith(r, struct {
			ID int `json:"id"`
		}{6})
		return web.Back()
	})
	route.Post("/tests/close-with-false", func(r *web.Request) *web.Response {
		modal.CloseWith(r, false)
		return web.Back()
	})
	route.Post("/tests/close-with-nil", func(r *web.Request) *web.Response {
		modal.CloseWith(r, nil)
		return web.Back()
	})
	route.Post("/tests/close-all-with-nil", func(r *web.Request) *web.Response {
		modal.CloseAllWith(r, nil)
		return web.Back()
	})
	route.Post("/tests/close-one-level", func(r *web.Request) *web.Response {
		modal.CloseLevels(r, 1)
		return web.Back()
	})
	route.Post("/tests/close-two-levels", func(r *web.Request) *web.Response {
		modal.CloseLevels(r, 2)
		return web.Back().With("message", "Saved")
	})
}

func newApp(t *testing.T, packages ...laravel.Package) *laraveltest.Client {
	t.Helper()

	return laraveltest.New(t, laravel.Options{
		Packages: packages,
		Views:    views,
		Routes:   laravel.Routes{Web: routes},
		Middleware: func(m *laravel.Middleware, _ *config.Config) {
			m.Web.Append(inertia.Middleware{})
		},
	})
}

func TestADirectVisitRendersAPageMarkedWithItsBaseURL(t *testing.T) {
	client := newApp(t, modal.New())

	res := client.Get("/users/1/edit").AssertOK()

	modaltest.AssertModal(t, res, "EditUser")
	modaltest.AssertBaseURL(t, res, "/users")
	res.AssertProp("user.id", 1).
		AssertProp("roles.1", "Admin").
		AssertProp(modal.Prop, map[string]any{"baseUrl": "/users", "replace": false})
}

func TestItUsesTheBaseURLOfTheOpenModals(t *testing.T) {
	client := newApp(t, modal.New())

	res := client.WithHeader("X-Inertia", "true").
		WithHeader(modal.HeaderModal, "modal-1").
		WithHeader(modal.HeaderBaseURL, "http://example.com/visit?page=2").
		Get("/users/1/edit").
		AssertOK().
		AssertHeader("X-Inertia", "true")

	modaltest.AssertModal(t, res, "EditUser")
	modaltest.AssertBaseURL(t, res, "/visit?page=2")
}

func TestItTakesTheRefererOfAnInertiaVisitAsTheBaseURL(t *testing.T) {
	client := newApp(t, modal.New())

	res := client.WithHeader("X-Inertia", "true").
		From("http://example.com/tests/blade-page").
		Get("/users/1/edit")

	modaltest.AssertBaseURL(t, res, "/tests/blade-page")
}

func TestItIgnoresTheRefererOfDirectVisits(t *testing.T) {
	client := newApp(t, modal.New())

	modaltest.AssertBaseURL(t, client.From("http://example.com/dashboard").Get("/users/1/edit"), "/users")
}

func TestItIgnoresURLsFromTheBrowserOnAnotherOrigin(t *testing.T) {
	client := newApp(t, modal.New())
	inertiaVisit := client.WithHeader("X-Inertia", "true")

	res := inertiaVisit.WithHeader(modal.HeaderBaseURL, "https://evil.test/phish").
		From("http://example.com:8080/dashboard").
		Get("/users/1/edit")
	modaltest.AssertBaseURL(t, res, "/users")

	res = inertiaVisit.WithHeader(modal.HeaderBaseURL, `/\evil.test/phish`).Get("/users/1/edit")
	modaltest.AssertBaseURL(t, res, "/users")
}

func TestItRendersWithoutABaseURLWhenNoneIsKnown(t *testing.T) {
	client := newApp(t, modal.New())

	res := client.Get("/roles/create").AssertOK()

	modaltest.AssertModal(t, res, "CreateRole")
	modaltest.AssertBaseURL(t, res, "")
	res.AssertProp("name", "Test Name")
}

func TestAModalCanReplaceTheModalItOpensFrom(t *testing.T) {
	client := newApp(t, modal.New())

	client.Get("/tests/replace-modal").AssertProp(modal.Prop+".replace", true)
	client.Get("/tests/replace-modal-unless").AssertProp(modal.Prop+".replace", false)
}

func TestItTurnsANamedRouteIntoAPath(t *testing.T) {
	client := newApp(t, modal.New())

	modaltest.AssertBaseURL(t, client.Get("/tests/show-modal"), "/users/5")
	modaltest.AssertBaseURL(t, client.Get("/tests/url-modal"), "/users?page=3")
	client.Get("/tests/missing-route-modal").AssertServerError()
}

func TestBackReturnsToTheBaseURLOfTheOpenModals(t *testing.T) {
	client := newApp(t, modal.New())
	fromModal := client.From("http://example.com/users/1/edit")

	fromModal.WithHeader(modal.HeaderBaseURL, "http://example.com/users?page=2").
		Put("/users/1", nil).
		AssertRedirect("http://example.com/users?page=2").
		AssertInvalid("name", "email")

	fromModal.WithHeader(modal.HeaderBaseURL, "http://example.com/users").
		Put("/users/1", url.Values{"name": {"Updated"}, "email": {"updated@example.com"}}).
		AssertRedirect("http://example.com/users").
		AssertSessionHas("message", "User updated successfully!")
}

func TestBackReturnsToTheBaseURLOfAnInertiaVisit(t *testing.T) {
	client := newApp(t, modal.New())

	client.WithoutRedirects().
		From("http://example.com/users/1/edit").
		WithHeader("X-Inertia", "true").
		WithHeader(modal.HeaderBaseURL, "http://example.com/users").
		Put("/users/1", nil).
		AssertStatus(http.StatusSeeOther).
		AssertHeader("Location", "http://example.com/users")
}

func TestHandlersReadTheBaseURLAsTheReferer(t *testing.T) {
	client := newApp(t, modal.New())
	fromModal := client.From("http://example.com/users/1/edit")

	fromModal.WithHeader(modal.HeaderBaseURL, "http://example.com/users?page=2").
		Get("/tests/referer").
		AssertSee("http://example.com/users?page=2")

	fromModal.WithHeader(modal.HeaderBaseURL, "https://evil.test/users").
		Get("/tests/referer").
		AssertSee("http://example.com/users/1/edit")
}

func TestBackKeepsWhatTheRedirectAdds(t *testing.T) {
	client := newApp(t, modal.New())
	fromModal := client.WithoutRedirects().From("http://example.com/users/1/edit")

	fromModal.WithHeader(modal.HeaderBaseURL, "http://example.com/users?page=2").
		Put("/tests/back-to-tab", nil).
		AssertHeader("Location", "http://example.com/users?page=2&tab=roles")

	fromModal.WithHeader("X-Inertia", "true").
		WithHeader(modal.HeaderBaseURL, "http://example.com/users").
		Put("/tests/back-to-roles", nil).
		AssertStatus(http.StatusConflict).
		AssertHeader("X-Inertia-Redirect", "http://example.com/users#roles")
}

func TestARedirectCanCloseModals(t *testing.T) {
	client := newApp(t, modal.New())
	fromUsers := client.From("http://example.com/users")

	cases := map[string]any{
		"/tests/close-modal":           "top",
		"/tests/close-all-modals":      "all",
		"/tests/close-levels":          map[string]any{"levels": 2, "result": map[string]any{"id": 5}},
		"/tests/close-all-with-result": map[string]any{"all": true, "result": "done"},
		"/tests/close-with-struct":     map[string]any{"levels": 1, "result": map[string]any{"id": 6}},
		"/tests/close-with-false":      map[string]any{"levels": 1, "result": false},
		"/tests/close-with-nil":        "top",
		"/tests/close-all-with-nil":    "all",
		"/tests/close-one-level":       "top",
		"/tests/close-two-levels":      map[string]any{"levels": 2},
	}
	for path, instruction := range cases {
		t.Run(path, func(t *testing.T) {
			fromUsers.Post(path, nil).
				AssertRedirect("http://example.com/users").
				AssertInertia("Users").
				AssertFlash(modal.FlashClose, instruction)
		})
	}

	fromUsers.Post("/tests/close-two-levels", nil).AssertSessionHas("message", "Saved")
}

func TestClosingModalsNeedsAtLeastOneLevel(t *testing.T) {
	assertPanics(t, "Closing modals needs at least one level, 0 given.", func() {
		modal.CloseLevels(nil, 0)
	})
}

func TestAModalNeedsTheMiddleware(t *testing.T) {
	client := newApp(t)

	client.Get("/users").AssertOK()
	client.Get("/roles/create").AssertServerError()
}

func TestAnApplicationMayAppendTheMiddlewareItself(t *testing.T) {
	client := laraveltest.New(t, laravel.Options{
		Views:  views,
		Routes: laravel.Routes{Web: routes},
		Middleware: func(m *laravel.Middleware, _ *config.Config) {
			m.Web.Append(modal.Middleware{}, inertia.Middleware{})
		},
	})

	modaltest.AssertBaseURL(t, client.Get("/users/1/edit"), "/users")
}
