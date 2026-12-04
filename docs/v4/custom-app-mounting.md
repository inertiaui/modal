# Custom App Mounting

The `withModal` function from the [Inertia.js configuration](/v4/installation#inertia-js-configuration) covers most apps. To mount the app with your own `setup` function instead, wrap Inertia's `App` in the `ModalRoot` component. `ModalRoot` renders the modal stack next to your pages, and renders the [skeleton](/v4/base-route-url#skeleton) beneath a modal that opens on a [direct visit](/v4/base-route-url#direct-visits). It reads the initial page from the `App`, so it needs no props of its own.

## Vue

In Vue, render `ModalRoot` with the Inertia `App` as its default slot:

<!-- TODO(adapter): confirm how the Vue ModalRoot receives the App, and whether it takes a skeleton prop or slot. -->

```js
import { ModalRoot } from '@inertiaui/modal-vue' // [!code ++]

createInertiaApp({
    setup({ el, App, props, plugin }) {
        createApp({ render: () => h(App, props) }) // [!code --]
        createApp({ render: () => h(ModalRoot, () => h(App, props)) }) // [!code ++]
            .use(plugin)
            .mount(el)
    },
})
```

## React

In React, render the Inertia `App` as the child of `ModalRoot`:

```jsx
import { ModalRoot } from '@inertiaui/modal-react' // [!code ++]

createInertiaApp({
    setup({ el, App, props }) {
        createRoot(el).render(
            <App {...props} /> // [!code --]
            <ModalRoot> // [!code ++]
                <App {...props} /> // [!code ++]
            </ModalRoot> // [!code ++]
        )
    },
})
```

`ModalRoot` finds the `App` inside its child, so you may keep providers or `StrictMode` around the `App`. React apps don't need a provider for the modals, so `useModalStack` and `useModal` work in any component that `ModalRoot` renders.

To use another skeleton than the one from the configuration, pass a component to the `skeleton` prop:

```jsx
import { ModalRoot } from '@inertiaui/modal-react'
import AppSkeleton from './Layouts/AppSkeleton'

createInertiaApp({
    setup({ el, App, props }) {
        createRoot(el).render(
            <ModalRoot skeleton={AppSkeleton}>
                <App {...props} />
            </ModalRoot>
        )
    },
})
```

## Server-Side Rendering

A custom `setup` function in your `ssr.js` file wraps the app in `ModalRoot` the same way. On a direct visit to a modal URL, the server renders the skeleton, and the modal opens once the page hydrates in the browser.
