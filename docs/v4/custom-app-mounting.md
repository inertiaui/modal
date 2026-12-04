# Custom App Mounting

The `withModal` function from the [Inertia.js configuration](/v4/installation#inertia-js-configuration) covers most apps. To mount the app with your own `setup` function instead, wrap the Inertia app in the `ModalRoot` component. `ModalRoot` renders the modal stack next to your pages, and renders the skeleton beneath a modal that opens on a [direct visit](/v4/base-route-url#direct-visits).

<!-- TODO(adapter): confirm how ModalRoot receives the app, whether it needs the initial page as a prop, and how it supplies the skeleton for the initial page. -->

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

React apps don't need a provider around the app, so `useModalStack` and `useModal` work in any component that `ModalRoot` renders.

## Server-Side Rendering

A custom `setup` function in your `ssr.js` file wraps the app in `ModalRoot` the same way. A direct visit to a modal URL then renders the skeleton on the server, and the modal opens once the page hydrates in the browser.

<!-- TODO(adapter): confirm what the server renders for a direct visit to a modal URL, the skeleton alone or the skeleton with the modal. -->
