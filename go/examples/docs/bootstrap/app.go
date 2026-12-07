// Package bootstrap configures the application that the docs examples belong to.
package bootstrap

import (
	modal "github.com/inertiaui/modal/go"
	laravel "go.laravel.com"
)

func Options() laravel.Options {
	return laravel.Options{
		Packages: []laravel.Package{modal.New()},
	}
}
