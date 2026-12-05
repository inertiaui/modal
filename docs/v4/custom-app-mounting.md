# Custom App Mounting

The `withModal` function from the [Inertia.js configuration](/v4/installation#inertia-js-configuration) covers most apps. To mount the app with your own `setup` function instead, wrap Inertia's `App` in the `ModalRoot` component. `ModalRoot` renders the modal stack next to your pages, and renders the [skeleton](/v4/base-route-url#skeleton) beneath a modal that opens on a [direct visit](/v4/base-route-url#direct-visits). It reads the initial page from the `App`, so it needs no props of its own. `ModalRoot` throws an error when it finds no `App` among its children.

## Vue

In Vue, render `ModalRoot` with the Inertia `App` as its default slot:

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

Inside the slot, the `App` may sit inside other elements, or in the default slot of a provider component.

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

## Skeleton

To use another [skeleton](/v4/base-route-url#skeleton) than the one from the configuration, pass a component to the `skeleton` prop of `ModalRoot`:

::: code-group

```js [Vue]
import { ModalRoot } from '@inertiaui/modal-vue'
import AppSkeleton from './Layouts/AppSkeleton.vue'

createInertiaApp({
    setup({ el, App, props, plugin }) {
        createApp({ render: () => h(ModalRoot, { skeleton: AppSkeleton }, () => h(App, props)) })
            .use(plugin)
            .mount(el)
    },
})
```

```jsx [React]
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

:::

In Vue, you may also render the skeleton in the `skeleton` slot of `ModalRoot`. Unlike the component from the prop, the slot doesn't receive the props of the modal page. The prop takes precedence over the slot, and both take precedence over the `skeleton` configuration option:

```js
h(ModalRoot, null, {
    default: () => h(App, props),
    skeleton: () => h('div', { class: 'min-h-screen bg-background' }),
})
```

## Server-Side Rendering

A custom `setup` function in your `ssr.js` file wraps the app in `ModalRoot` the same way. On a direct visit to a modal URL, the server renders the skeleton, and the modal opens once the page hydrates in the browser.
