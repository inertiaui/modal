# Installation

There are two ways to install Inertia Modal. First, you may install the package with Composer. This package contains the Laravel package as well as the frontend packages, so the frontend package always stays in sync with the backend package. Alternatively, you may install the frontend package separately with npm, but then you manage the versions of the frontend and backend packages yourself.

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
pnpm add file:vendor/inertiaui/modal/vue
```

```bash [React]
# npm
npm install vendor/inertiaui/modal/react

# bun
bun add vendor/inertiaui/modal/react

# pnpm
pnpm add file:vendor/inertiaui/modal/react
```

:::

::: info pnpm users
pnpm needs the `file:` protocol, as in `pnpm add file:...`, instead of `pnpm install`. This makes pnpm resolve transitive dependencies such as `@inertiaui/vanilla` correctly.
:::

## NPM Installation

You may also install the frontend package separately:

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

Your app may already have a `withApp` function, such as one that registers a plugin or wraps the app in a provider. In that case, call `withModal` from it:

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

<!-- TODO(adapter): on Inertia 3.11, setLayoutProps() values don't reach the layouts of pages rendered under withModal in React. Vue should work but is untested. Document the limitation, or the Inertia version that lifts it, once that's settled. -->

The `withApp` option also runs during server-side rendering, so `withModal` covers SSR as well. To mount the app with your own `setup` function instead, use the `ModalRoot` component, as described in [Custom App Mounting](/v4/custom-app-mounting).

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

The theme also tells Tailwind where to find the package's classes, so your CSS needs no `@source` line for Inertia Modal. Apps built on a Laravel starter kit should import `shadcn.css` as well, so the modals pick up the kit's colors and radius. See [Styling](/v4/styling) for both files and the tokens you may customize.
