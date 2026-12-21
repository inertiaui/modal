// Command laravel is a Laravel Go application that serves the issue scenarios of the Inertia Modal
// demo app (demo-app/routes/issues.php) with the same Vue pages, for the browser tests in
// browser/.
package main

import (
	"context"
	"embed"
	"errors"
	"fmt"
	"io/fs"
	"strconv"

	modal "github.com/inertiaui/modal/go"
	laravel "go.laravel.com"
	"go.laravel.com/config"
	"go.laravel.com/inertia"
	"go.laravel.com/pagination"
	"go.laravel.com/routing"
	"go.laravel.com/str"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

//go:embed views
var files embed.FS

var views, _ = fs.Sub(files, "views")

func main() {
	laravel.Run(options())
}

func options() laravel.Options {
	return laravel.Options{
		Packages: []laravel.Package{modal.New()},
		Views:    views,
		Routes:   laravel.Routes{Web: routes},
		Middleware: func(m *laravel.Middleware, _ *config.Config) {
			m.Web.Append(inertia.Middleware{Share: share})
		},
	}
}

func share(r *web.Request) (inertia.Props, error) {
	return inertia.Props{
		"name":  "Inertia Modal for Laravel Go",
		"flash": map[string]any{"message": r.Session().Get("message")},
		"auth":  map[string]any{"user": nil},
	}, nil
}

// scenario is an issue scenario, as the /issues page of the demo app lists it.
type scenario struct {
	Issue int    `json:"issue"`
	Title string `json:"title"`
	Href  string `json:"href"`
}

var scenarios = []scenario{
	{156, "InfiniteScroll in a modal", "/issues/156"},
	{184, "A server modal replaces the one it opened from", "/issues/184"},
	{195, "Nested modals with navigate update the URL and the history", "/issues/195"},
	{215, "Visiting a modal URL directly", "/issues/215/modal"},
	{228, "Closing a modal from the server after a form submission", "/issues/228"},
	{263, "A modal request that redirects to a page", "/issues/263"},
	{285, "A failed modal request shows the error dialog", "/issues/285"},
	{294, "Once props aren't sent again when a modal reloads", "/issues/294"},
	{298, "Reloading the top of nested modals", "/issues/298"},
	{343, "Reloading the whole stack on close", "/issues/343"},
}

// scenarioPage returns a page with a link that opens the modal of a scenario.
func scenarioPage(issue int, href string, attrs map[string]any) web.Handler {
	title := ""
	for _, s := range scenarios {
		if s.Issue == issue {
			title = s.Title
		}
	}

	return func(r *web.Request) *web.Response {
		return inertia.Render("Issues/Scenario", inertia.Props{
			"issue": issue,
			"title": title,
			"links": []map[string]any{{"label": "Open modal", "href": href, "testid": "open-modal", "attrs": attrs}},
		})
	}
}

type user struct {
	ID   int    `json:"id"`
	Name string `json:"name"`
}

func infiniteScroll(r *web.Request) *web.Response {
	page := r.Page(4)
	var users []user
	for id := page.Offset() + 1; id <= min(page.Offset()+4, 12); id++ {
		users = append(users, user{id, fmt.Sprintf("User %d", id)})
	}

	return modal.Render("Issues/InfiniteScrollModal", inertia.Props{
		"users": inertia.Scroll(pagination.New(users, 12, page)),
	}, modal.BaseURL("/issues/156"))
}

func step(r *web.Request) int {
	n, _ := strconv.Atoi(r.PathValue("step"))

	return n
}

func replacingStep(r *web.Request) *web.Response {
	n := step(r)

	return modal.Render("Issues/StepModal", inertia.Props{
		"name": fmt.Sprintf("step-%d", n),
		"next": nextStep(n < 3, "/issues/184/%d", n+1),
	}, modal.BaseURL("/issues/184"), modal.Replace(n > 1))
}

func navigatingStep(r *web.Request) *web.Response {
	n := step(r)

	return modal.Render("Issues/StepModal", inertia.Props{
		"name":     fmt.Sprintf("step-%d", n),
		"next":     nextStep(n < 2, "/issues/195/%d", n+1),
		"navigate": true,
	}, modal.BaseURL("/issues/195"))
}

// nextStep returns the URL of the next step, or nil after the last one.
func nextStep(more bool, format string, n int) any {
	if !more {
		return nil
	}

	return fmt.Sprintf(format, n)
}

type something struct {
	Name string `json:"name"`
}

func (f *something) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Name, rule.Required))
}

func createSomething(r *web.Request) *web.Response {
	form, err := r.Validate[something]()
	if err != nil {
		return web.Fail(err)
	}

	modal.Close(r)

	return web.Back().With("message", "Created "+form.Name)
}

func onceProps(r *web.Request) *web.Response {
	return modal.Render("Issues/StepModal", inertia.Props{
		"name":   "once",
		"random": str.Random(16),
		"token": inertia.Once(inertia.Func(func(_ context.Context) (any, error) {
			return str.Random(16), nil
		})),
	}, modal.BaseURL("/issues/294"))
}

func nested(name string) web.Handler {
	return func(r *web.Request) *web.Response {
		var next any
		if name == "parent" {
			next = "/issues/298/child"
		}

		return modal.Render("Issues/StepModal", inertia.Props{
			"name":   name,
			"random": str.Random(16),
			"next":   next,
		}, modal.BaseURL("/issues/298"))
	}
}

func routes(route *routing.Router, _ *config.Config) {
	route.Get("/", func(r *web.Request) *web.Response {
		return web.Redirect("/issues")
	})
	route.Get("/issues", func(r *web.Request) *web.Response {
		return inertia.Render("Issues/Index", inertia.Props{"scenarios": scenarios})
	})

	route.Get("/issues/156", scenarioPage(156, "/issues/156/modal", map[string]any{}))
	route.Get("/issues/156/modal", infiniteScroll)

	route.Get("/issues/184", scenarioPage(184, "/issues/184/1", map[string]any{}))
	route.Get("/issues/184/{step}", replacingStep)

	route.Get("/issues/195", scenarioPage(195, "/issues/195/1", map[string]any{"navigate": true}))
	route.Get("/issues/195/{step}", navigatingStep)

	route.Get("/issues/215", scenarioPage(215, "/issues/215/modal", map[string]any{"navigate": true}))
	route.Get("/issues/215/modal", func(r *web.Request) *web.Response {
		return modal.Render("Issues/StepModal", inertia.Props{"name": "direct"}, modal.BaseURL("/issues/215"))
	})

	route.Get("/issues/228", scenarioPage(228, "/issues/228/create", map[string]any{}))
	route.Get("/issues/228/create", func(r *web.Request) *web.Response {
		return modal.Render("Issues/ServerCloseModal", nil, modal.BaseURL("/issues/228"))
	})
	route.Post("/issues/228", createSomething)

	route.Get("/issues/263", scenarioPage(263, "/issues/263/expired", map[string]any{}))
	route.Get("/issues/263/expired", func(r *web.Request) *web.Response {
		return web.Redirect("/issues/263").With("message", "Your session expired, please try again.")
	})

	route.Get("/issues/285", scenarioPage(285, "/issues/285/error", map[string]any{}))
	route.Get("/issues/285/error", func(r *web.Request) *web.Response {
		//lint:ignore ST1005 The error page shows this sentence, as it does in the Laravel PHP and Laravel Rust demos.
		return web.Fail(errors.New("The modal failed to load."))
	})

	route.Get("/issues/294", scenarioPage(294, "/issues/294/modal", map[string]any{}))
	route.Get("/issues/294/modal", onceProps)

	route.Get("/issues/298", scenarioPage(298, "/issues/298/parent", map[string]any{}))
	route.Get("/issues/298/parent", nested("parent"))
	route.Get("/issues/298/child", nested("child"))

	route.Get("/issues/343", func(r *web.Request) *web.Response {
		return inertia.Render("Issues/Scenario", inertia.Props{
			"issue": 343,
			"title": "Reloading the whole stack on close",
			"count": str.Random(16),
			"links": []map[string]any{{"label": "Open modal", "href": "/issues/343/parent", "testid": "open-modal"}},
		})
	})
	route.Get("/issues/343/parent", func(r *web.Request) *web.Response {
		return modal.Render("Issues/StepModal", inertia.Props{
			"name":   "parent",
			"random": str.Random(16),
			"next":   "/issues/343/child",
			"nextOptions": modal.NewVisit().Config(modal.NewConfig().
				ReloadOnCloseAll().
				ReloadOnCloseOnly("random", "count").
				CloseOnReloadError(404)),
		}, modal.BaseURL("/issues/343"))
	})
	route.Get("/issues/343/child", func(r *web.Request) *web.Response {
		return modal.Render("Issues/StepModal", inertia.Props{"name": "child"}, modal.BaseURL("/issues/343"))
	})
}
