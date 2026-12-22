# Inertia Modal for Laravel Go

> [!WARNING]
> Inertia Modal for Laravel Go is in beta, like Laravel Go itself. Releases before 1.0 may include breaking changes.

Open any route of a Laravel Go app in a modal or slideover, with the same Vue and React components as [Inertia Modal for Laravel PHP](https://github.com/inertiaui/modal). A handler returns `modal.Render` instead of `inertia.Render`, and a direct visit to the modal URL renders the modal on top of the page at its base URL.

**Read the [documentation](https://inertiaui.com/inertia-modal/docs/installation) to install the module and the frontend package.**

The module is in beta, so the command names its version:

```sh
go get github.com/inertiaui/modal/go@v0.1.0-beta.4
```

It requires Go 1.27 or later and works with every Laravel Go release from 0.1 to 0.5. Add `modal.New()` to the `Packages` of your application's options, which adds the `modal.Middleware` to the `web` group, then return a modal from a handler:

```go
package users

import (
	modal "github.com/inertiaui/modal/go"
	"go.laravel.com/inertia"
	"go.laravel.com/web"
)

func Create(r *web.Request) *web.Response {
	return modal.Render("Users/Create", inertia.Props{
		"roles": []string{"Admin", "Editor"},
	}, modal.BaseURL("/users"))
}
```

To close the modal once a form succeeds, call `modal.Close` before you return the redirect:

```go
func Store(r *web.Request) *web.Response {
	// Create the user...

	modal.Close(r)

	return web.Back()
}
```

## Testing

The module's tests run from this directory. The module in `examples/docs` compiles the examples in the docs, and the example app in `examples/laravel` runs the browser tests:

```sh
go test -race ./...
```

## License

The MIT License (MIT). Please see the [license file](LICENSE.md) for more information.
