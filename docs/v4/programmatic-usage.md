# Programmatic Usage

The `visitModal` function opens a modal from your own code, as described in [Basic Usage](/basic-usage#programmatic-usage). It also opens components, accepts options for the visit, and resolves to the modal it opens. The `useModalStack` function gives any component access to the open modals.

## Opening a Component

You may also pass a component to the `visitModal` function, such as a confirmation dialog you open from a store, a composable, or the action of a toast. The component needs no route and no `Modal` on the page. Its root is a `Modal` or `HeadlessModal` component, and it receives the `props` option as its props:

::: code-group

```vue [Vue]
<!-- ConfirmDelete.vue -->
<script setup>
import { Modal } from '@inertiaui/modal-vue'

defineProps({ name: String })
</script>

<template>
    <Modal max-width="sm" v-slot="{ close, resolve }">
        <h2>Delete {{ name }}?</h2>
        <button type="button" @click="close">Cancel</button>
        <button type="button" @click="resolve(true)">Delete</button>
    </Modal>
</template>
```

```jsx [React]
// ConfirmDelete.jsx
import { Modal } from '@inertiaui/modal-react'

export default function ConfirmDelete({ name }) {
    return (
        <Modal maxWidth="sm">
            {({ close, resolve }) => (
                <>
                    <h2>Delete {name}?</h2>
                    <button type="button" onClick={() => close()}>Cancel</button>
                    <button type="button" onClick={() => resolve(true)}>Delete</button>
                </>
            )}
        </Modal>
    )
}
```

:::

The code that opens it may then wait for the [result](/close-modal#closing-with-a-result) the modal closes with:

```js
import ConfirmDelete from './ConfirmDelete.vue'

const modal = await visitModal(ConfirmDelete, { props: { name: user.name } })
const { result } = await modal.closed

if (result) {
    router.delete(`/users/${user.id}`)
}
```

A component modal stacks on other modals, may [replace](/nested-stacked-modals#replacing-a-modal) the top modal, runs [before-close callbacks](/close-modal#before-close), and emits events like a modal from a URL. It renders inside Inertia's app, so it reaches the providers and plugins around the app. The [`useModal`](/modal-props#accessing-props-using-usemodal) function works in the components inside it. A component modal has no URL, so the `navigate` option and the request options don't apply to it.

## Options

The `visitModal` function accepts an object of options as its second argument:

```js
visitModal('/users/create', {
    method: 'post',
    data: { default_name: 'John Doe' },
    headers: { 'X-Header': 'Value' },
    queryStringArrayFormat: 'brackets',
    navigate: true,
    replace: false,
    instant: false,
    progress: { delay: 250 },
    config: {
        slideover: true,
    },
    listeners: {},
    beforeClose: ({ reason, cancelable, cancel }) => {},
    onStart: () => console.log('Start visiting modal'),
    onSuccess: () => console.log('Modal visit successful'),
    onError: () => console.log('Modal visit failed'),
    onAfterEnter: () => console.log('Modal finished its enter animation'),
    onClose: ({ reason, result }) => console.log('Modal closed'),
    onAfterLeave: () => console.log('Modal removed from DOM'),
    onClosePrevented: ({ reason, preventedBy }) => console.log('Modal stayed open'),
})
```

Modals open in the browser only, so call `visitModal` from an event handler or an effect, never while a component renders on the server.

The `config` option customizes the behavior and style of the modal, and takes the props listed in [Configuration](/configuration). The `queryStringArrayFormat` option may be `brackets` or `indices`. The `instant` option opens the modal at once with a loading panel, like the [`instant`](/prefetching#instant-modals) prop of the `ModalLink` component. The other options are covered on their own pages: `navigate` in [Base Route / URL](/base-route-url), `replace` in [Nested / Stacked Modals](/nested-stacked-modals#replacing-a-modal), `listeners` in [Event Bus](/event-bus), and `beforeClose`, `onClose`, and `onClosePrevented` in [Close Modal](/close-modal).

## The Modal Instance

The `visitModal` function returns a promise that resolves to the modal once it opens. The modal has the same properties and methods as the object the [`useModal`](/modal-props#accessing-props-using-usemodal) function returns, though in Vue its state values are plain values instead of computed refs:

```js
const modal = await visitModal('/users/create')

modal.on('userCreated', (user) => console.log(user))
```

Its `closed` property is a promise that resolves once the modal closes, with the `reason` and the `result` it closed with. See [Closing With a Result](/close-modal#closing-with-a-result) for more. For an [instant modal](/prefetching#instant-modals), `visitModal` resolves to the modal once its page shows, or to the closed modal once the user closes it before that.

## Non-Modal Responses

A modal route may return `Inertia::render` instead of `Inertia::modal`. Its page still opens as a modal, without a [base route](/base-route-url) for direct visits. A modal request that the server redirects to another page, such as the login page after the session expired, renders that page as a regular page instead, and the promise that `visitModal` returns rejects. Error responses go through Inertia's own error handling, like a regular visit.

## The Modal Stack

The `useModalStack` function gives any component access to the open modals. It needs no provider, and returns the modals from bottom to top as `stack` and the URL of the page beneath them as `baseUrl`, together with the `visitModal`, `prefetch`, `flushPrefetchedModals`, and `closeAll` functions:

::: code-group

```js [Vue]
import { useModalStack } from '@inertiaui/modal-vue'

const { stack, closeAll } = useModalStack()
```

```js [React]
import { useModalStack } from '@inertiaui/modal-react'

const { stack, closeAll } = useModalStack()
```

:::

The `stack` holds modal instances, like the one `visitModal` resolves to. In Vue, `stack` is a computed ref, so read `stack.value` in your script. In React, `stack` is a new array whenever the stack or one of its modals changes, so the components that read it re-render.

The `baseUrl` is the URL of the page beneath the modals, which differs from the address bar while a modal opened with [`navigate`](/base-route-url#open-a-modal-with-its-url) shows its own URL there. It is `null` while the stack is empty, and for a modal visited directly without a [base URL](/base-route-url). In Vue, `baseUrl` is a computed ref as well.

The `closeAll` function closes every modal, top first, and runs their [before-close callbacks](/close-modal#before-close). To skip the callbacks and the leave transitions, pass `true`:

```js
closeAll(true)
```
