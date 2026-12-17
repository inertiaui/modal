# Installation

Inertia Modal works with Laravel PHP, Laravel Rust, and Laravel Go, and all three use the same Vue and React packages. On Laravel PHP, you may install it in two ways. The Composer package contains the Laravel package as well as the frontend packages, so the frontend package always stays in sync with the backend package. You may also install the frontend package separately with npm, but then you manage the versions of the frontend and backend packages yourself.

On Laravel Rust, install the crate with [Cargo](#cargo-installation) and the frontend package with [npm](#npm-installation). On Laravel Go, install the module with [`go get`](#go-installation) and the frontend package with [npm](#npm-installation).

## Composer Installation

```bash
composer require inertiaui/modal:^4.0.0
```

After installing the package, link the Vue or React package into your project. This creates a symlink in your `node_modules` directory to the package in the `vendor` directory:

::: code-group

```bash [Vue]
# npm
npm install vendor/inertiaui/modal/vue

# bun
bun add vendor/inertiaui/modal/vue

# pnpm
pnpm add @inertiaui/modal-vue@file:vendor/inertiaui/modal/vue
```

```bash [React]
# npm
npm install vendor/inertiaui/modal/react

# bun
bun add vendor/inertiaui/modal/react

# pnpm
pnpm add @inertiaui/modal-react@file:vendor/inertiaui/modal/react
```

:::

::: info pnpm users
pnpm needs the package name and the `file:` protocol, as in `pnpm add @inertiaui/modal-react@file:...`. The `file:` protocol makes pnpm resolve transitive dependencies such as `@inertiaui/vanilla` correctly, and pnpm 12 rejects a path without the package name.
:::

## Cargo Installation

On Laravel Rust, add the `inertiaui-modal` crate to your application. The crate is in beta, so the command names its version:

```bash
cargo add inertiaui-modal@0.1.0-beta.3
```

::: warning Beta
Inertia Modal for Laravel Rust is in beta, like Laravel Rust itself. Releases before 1.0 may include breaking changes.
:::

The crate works with every `laravel-rust` 0.1, 0.2, 0.3, and 0.4 release and needs its `inertia` feature, which new applications enable. Next, add the `ModalServiceProvider` to the `with_providers` call in your application's `src/app.rs`:

```rust
use inertiaui_modal::ModalServiceProvider;
use laravel::Application;

Application::configure()
    .with_providers(|providers| {
        providers.add(ModalServiceProvider);
    })
```

The provider adds the `HandleModalRequests` middleware to the `web` group, so redirects return to the page beneath the modals, as described in [Redirecting Back](/base-route-url#redirecting-back). Then install the Vue or React package from [npm](#npm-installation).

New Laravel Rust applications start with React. To use Vue instead, set up Inertia's Vue adapter as described in the [Inertia documentation](https://inertiajs.com/docs/v3/installation/client-side-setup).

## Go Installation

On Laravel Go, add the `github.com/inertiaui/modal/go` module to your application. The module is in beta, so the command names its version:

```bash
go get github.com/inertiaui/modal/go@v0.1.0-beta.2
```

::: warning Beta
Inertia Modal for Laravel Go is in beta, like Laravel Go itself. Releases before 1.0 may include breaking changes.
:::

The module works with Laravel Go 0.1 and 0.2. Next, add the package to the `Packages` of the options in your application's `bootstrap/app.go`:

```go
# package bootstrap
#
import (
	modal "github.com/inertiaui/modal/go"
	laravel "go.laravel.com"
)

func Options() laravel.Options {
	return laravel.Options{
		Packages: []laravel.Package{modal.New()},

		// ...
	}
}
```

Go lists the module as `// indirect` in your `go.mod` file until your code imports it, so run `go mod tidy` once you've added the package. The package adds the `modal.Middleware` to the `web` group, so redirects return to the page beneath the modals, as described in [Redirecting Back](/base-route-url#redirecting-back). Then install the Vue or React package from [npm](#npm-installation).

New Laravel Go applications start with React as well. To use Vue instead, set up Inertia's Vue adapter as described in the [Inertia documentation](https://inertiajs.com/docs/v3/installation/client-side-setup).

## NPM Installation

On Laravel Rust and Laravel Go, or to manage the version of the frontend package yourself on Laravel PHP, install the Vue or React package from npm:

::: code-group

```bash [Vue]
npm install @inertiaui/modal-vue@^4.0.0
```

```bash [React]
npm install @inertiaui/modal-react@^4.0.0
```

:::

## Inertia.js Configuration

Inertia Modal hooks into your Inertia app through the `withApp` option of `createInertiaApp`. Pass it the `withModal` function from the package:

::: code-group

```js [Vue]
import { createInertiaApp } from '@inertiajs/vue3'
import { withModal } from '@inertiaui/modal-vue' // [!code ++]

createInertiaApp({
    withApp: withModal, // [!code ++]
})
```

```jsx [React]
import { createInertiaApp } from '@inertiajs/react'
import { withModal } from '@inertiaui/modal-react' // [!code ++]

createInertiaApp({
    withApp: withModal, // [!code ++]
})
```

:::

Your app may already have a `withApp` function, such as one that registers a plugin or wraps the app in a provider. To keep it, call `withModal` from that function:

::: code-group

```js [Vue]
createInertiaApp({
    withApp(app, options) {
        app.use(i18n)
        withModal(app, options) // [!code ++]
    },
})
```

```jsx [React]
createInertiaApp({
    withApp(app) {
        return <ThemeProvider>{app}</ThemeProvider> // [!code --]
        return withModal(<ThemeProvider>{app}</ThemeProvider>) // [!code ++]
    },
})
```

:::

In React, `withModal` finds Inertia's app inside the element you pass it, so the app may sit inside providers or `StrictMode`. The React package also works with the React Compiler, which the Laravel React starter kit turns on, without extra setup.

Modals render next to your pages, inside Inertia's app. Anything you provide around the app, such as the `ThemeProvider` above or a Vue plugin, reaches the modals as well. A provider in a persistent layout doesn't, as the modals render outside the layout.

::: warning Layout Props in React
In React, the values a page passes to Inertia's [`setLayoutProps`](https://inertiajs.com/docs/v3/the-basics/layouts#dynamic-props) function don't reach its layouts while Inertia Modal wraps the app, as Inertia's React adapter only applies them to a page it renders itself. Pass these props with the `layout` property of the page instead, as [static props](https://inertiajs.com/docs/v3/the-basics/layouts#static-props) or [callback props](https://inertiajs.com/docs/v3/the-basics/layouts#callback-props):

```jsx
Profile.layout = (props) => [Layout, { title: `Profile: ${props.auth.user.name}` }]
```

The Vue package passes the values of `setLayoutProps` to the layouts as usual.
:::

The `withApp` option also runs during server-side rendering, so `withModal` covers SSR as well. To mount the app with your own `setup` function instead, use the `ModalRoot` component, as described in [Custom App Mounting](/custom-app-mounting).

## Tailwind Configuration

Inertia Modal builds on Tailwind CSS 4.3 or later. Import the package theme in your application CSS, after Tailwind itself:

::: code-group

```css [Vue]
@import 'tailwindcss';
@import '@inertiaui/modal-vue/theme.css';
```

```css [React]
@import 'tailwindcss';
@import '@inertiaui/modal-react/theme.css';
```

:::

The theme also tells Tailwind where to find the package's classes, so your CSS needs no `@source` line for Inertia Modal. Apps built on a Laravel starter kit should import `shadcn.css` as well, so the modals pick up the kit's colors and radius. See [Styling](/styling) for both files and the tokens you may customize.

An app that renders every modal with its own UI on the `HeadlessModal` component needs neither file. Its bundle may leave out the styled components as well, with the [headless entry](/headless-mode#headless-entry) of the package.
