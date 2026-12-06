package modal_test

import (
	"encoding/json/v2"
	"fmt"
	"net/http/httptest"

	modal "github.com/inertiaui/modal/go"
	laravel "go.laravel.com"
	"go.laravel.com/config"
	"go.laravel.com/crypt"
	"go.laravel.com/inertia"
	"go.laravel.com/routing"
	"go.laravel.com/web"
)

func Example() {
	app, err := laravel.New(laravel.Options{
		Env:      config.NewEnv(map[string]string{"APP_KEY": crypt.GenerateKey(crypt.AES256CBC)}),
		Packages: []laravel.Package{modal.New()},
		Routes: laravel.Routes{Web: func(route *routing.Router, _ *config.Config) {
			route.Get("/users/create", func(r *web.Request) *web.Response {
				return modal.Render("Users/Create", inertia.Props{
					"roles": []string{"Admin", "Editor"},
				}, modal.BaseURL("/users"))
			})
		}},
		Middleware: func(m *laravel.Middleware, _ *config.Config) {
			m.Web.Append(inertia.Middleware{})
		},
	})
	if err != nil {
		panic(err)
	}
	defer app.Close()

	// A direct visit, as Inertia's router makes it.
	request := httptest.NewRequest("GET", "http://localhost/users/create", nil)
	request.Header.Set("X-Inertia", "true")
	response := httptest.NewRecorder()
	app.ServeHTTP(response, request)

	var page struct {
		Component string         `json:"component"`
		Props     map[string]any `json:"props"`
	}
	if err := json.Unmarshal(response.Body.Bytes(), &page); err != nil {
		panic(err)
	}
	fmt.Println(page.Component, page.Props[modal.Prop])
	// Output: Users/Create map[baseUrl:/users replace:false]
}

func ExampleNewVisit() {
	visit := modal.NewVisit().
		Navigate().
		Config(modal.NewConfig().Slideover().MaxWidth("xl"))

	encoded, err := json.Marshal(visit)
	if err != nil {
		panic(err)
	}
	fmt.Println(string(encoded))
	// Output: {"method":null,"navigate":true,"replace":null,"data":null,"headers":null,"config":{"type":"slideover","modal":false,"slideover":true,"closeButton":null,"closeExplicitly":null,"closeOnClickOutside":null,"closeOnEscape":null,"initialFocus":null,"finalFocus":null,"blocking":null,"maxWidth":"xl","paddingClasses":null,"panelClasses":null,"position":null,"stack":null,"role":null,"scroll":null,"fullscreen":null,"fullscreenBelow":null,"swipeToClose":null,"sheetBelow":null},"queryStringArrayFormat":null,"progress":null,"instant":null}
}
