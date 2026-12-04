# Basic Usage

As described in the [introduction](/v4/introduction), Inertia Modal has two main components: `Modal` and `ModalLink`. This page covers both components, and how to open a modal from your own code.

To use the components, import them into your page:

::: code-group

```vue [Vue]
<script setup>
import { Modal, ModalLink } from '@inertiaui/modal-vue'
</script>
```

```jsx [React]
import { Modal, ModalLink } from '@inertiaui/modal-react'
```

:::

In a Vue app, you may also register the components globally from the `withApp` function in your `app.js` file:

<!-- TODO(adapter): confirm the withModal signature, (app, options). -->

```js
import { Modal, ModalLink, withModal } from '@inertiaui/modal-vue'

createInertiaApp({
    withApp(app, options) {
        withModal(app, options)

        app.component('Modal', Modal)
        app.component('ModalLink', ModalLink)
    },
})
```

## `Modal` Component

The `Modal` component wraps the content of the modal. You may place any content inside it, such as forms, tables, or other components:

::: code-group

```vue [Vue]
<template>
    <Modal>
        <h1>Create User</h1>
        <form>
            <!-- Form fields -->
        </form>
    </Modal>
</template>
```

```jsx [React]
export default function CreateUserModal() {
    return (
        <Modal>
            <h1>Create User</h1>
            <form>
                {/* Form fields */}
            </form>
        </Modal>
    );
}
```

:::

### `Modal` Events

The `Modal` component emits several events that you may listen to:

- `after-leave`: Triggered after the modal has been removed from the DOM.
- `blur`: Triggered when the modal loses focus because another modal opened on top of it.
- `close`: Triggered when the modal closes.
- `focus`: Triggered when the modal gains focus because the modal on top of it closed.
- `success`: Triggered when the modal has been fetched and opened.

<!-- TODO(adapter): confirm the event names of the Modal component. -->

::: code-group

```vue [Vue]
<template>
    <Modal @close="doSomething">
        <!-- ... -->
    </Modal>
</template>
```

```jsx [React]
export default function CreateUserModal() {
    return (
        <Modal onClose={() => doSomething()}>
            {/* ... */}
        </Modal>
    );
}
```

:::

### Customizing the Modal

You may add props to the `Modal` component to customize its behavior and style, such as `slideover` to open the page as a slideover. See [Configuration](/v4/configuration) for all available props.

## `ModalLink` Component

The `ModalLink` component works like Inertia's [built-in `Link` component](https://inertiajs.com/links), but opens the linked route in a modal. It renders an anchor tag (`<a>`) with the given `href`:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create">
            Create User
        </ModalLink>
    );
}
```

:::

Cmd-clicking or Ctrl-clicking a `ModalLink` opens its URL in a new browser tab, like a regular link. The new tab loads the URL as a [direct visit](/v4/base-route-url#direct-visits), so the modal opens there over its base page.

<!-- TODO(adapter): confirm whether middle clicks open a new tab too, and what modifier clicks do on a ModalLink rendered as a button. -->

### Method and Data

The `method` prop sets the HTTP method of the modal request, which is `get` by default. With the `data` prop, you may pass additional data to the backend:

::: code-group

```vue [Vue]
<template>
    <ModalLink
        href="/users/create"
        method="post"
        :data="{ default_name: 'John Doe' }"
    >
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink
            href="/users/create"
            method="post"
            data={{ default_name: 'John Doe' }}
        >
            Create User
        </ModalLink>
    );
}
```

:::

### Headers

To send additional headers with the modal request, you may use the `headers` prop:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" :headers="{ 'X-Header': 'Value' }">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" headers={{ 'X-Header': 'Value' }}>
            Create User
        </ModalLink>
    );
}
```

:::

### Custom Tag

The `as` prop changes the tag that `ModalLink` renders, such as a button instead of an anchor tag:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" as="button">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" as="button">
            Create User
        </ModalLink>
    );
}
```

:::

In Vue, you may also pass a component to the `as` prop:

```vue
<script setup>
import { ModalLink } from '@inertiaui/modal-vue'
import MyCustomButton from './MyCustomButton.vue'
</script>

<template>
    <ModalLink href="/users/create" :as="MyCustomButton">
        Create User
    </ModalLink>
</template>
```

### Prefetching

To load a modal before the user clicks its link, you may use the `prefetch` prop. Opening a prefetched modal doesn't wait for the server. The prop accepts the following values:

- `true`: Shorthand for `hover`.
- `hover`: Prefetch when the user hovers over the link, after a short delay that skips accidental hovers.
- `click`: Prefetch on mousedown, right before the click registers.
- `mount`: Prefetch as soon as the component mounts.

<!-- TODO(adapter): confirm the hover delay, 75 ms in 3.x. -->

You may pass a single value or an array of values:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" prefetch="hover">
        Create User
    </ModalLink>

    <ModalLink href="/users/create" :prefetch="['hover', 'click']">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <>
            <ModalLink href="/users/create" prefetch="hover">
                Create User
            </ModalLink>

            <ModalLink href="/users/create" prefetch={['hover', 'click']}>
                Create User
            </ModalLink>
        </>
    );
}
```

:::

#### Cache Duration

Prefetched modals stay cached for 30 seconds by default. You may change this with the `cache-for` prop, in milliseconds:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" prefetch="hover" :cache-for="60000">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" prefetch="hover" cacheFor={60000}>
            Create User
        </ModalLink>
    );
}
```

:::

#### Prefetch Events

The `ModalLink` component emits events when prefetching starts and completes:

::: code-group

```vue [Vue]
<template>
    <ModalLink
        href="/users/create"
        prefetch="hover"
        @prefetching="console.log('Prefetching...')"
        @prefetched="console.log('Prefetched!')"
    >
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink
            href="/users/create"
            prefetch="hover"
            onPrefetching={() => console.log('Prefetching...')}
            onPrefetched={() => console.log('Prefetched!')}
        >
            Create User
        </ModalLink>
    );
}
```

:::

### Progress Bar

Inertia's progress bar shows once a modal request takes longer than 250 milliseconds. To change the delay of one link, you may pass the `progress` prop:

<!-- TODO(adapter): confirm the progress prop name on ModalLink. -->

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" :progress="{ delay: 500 }">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" progress={{ delay: 500 }}>
            Create User
        </ModalLink>
    );
}
```

:::

Passing `false` hides the progress bar for the link. To change the default for every modal, see [Progress Bar](/v4/configuration#progress-bar) in the configuration.

### Loading State

The `ModalLink` component has a `loading` slot prop that you may use to show a loading state while the modal is being fetched:

<!-- TODO(adapter): confirm the loading slot prop and the React render prop. -->

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" #default="{ loading }">
        {{ loading ? 'Loading...' : 'Create User' }}
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create">
            {({ loading }) => (
                <span>{loading ? 'Loading...' : 'Create User'}</span>
            )}
        </ModalLink>
    );
}
```

:::

### `ModalLink` Events

You may also listen to the events of the `ModalLink` component. The `start` and `success` events fire when the modal request starts and once the modal opens:

<!-- TODO(adapter): confirm the event names of ModalLink. -->

::: code-group

```vue [Vue]
<script setup>
import { ref } from 'vue'

const loading = ref(false)
</script>

<template>
    <ModalLink href="/users/create" @start="loading = true" @success="loading = false">
        <!-- ... -->
    </ModalLink>
</template>
```

```jsx [React]
import { useState } from 'react'

export default function UserIndex() {
    const [loading, setLoading] = useState(false)

    return (
        <ModalLink
            href="/users/create"
            onStart={() => setLoading(true)}
            onSuccess={() => setLoading(false)}
        >
            {/* ... */}
        </ModalLink>
    );
}
```

:::

The `error` event fires when the modal request fails:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" @error="errorToast('Whoops! Something went wrong.')">
        <!-- ... -->
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" onError={() => errorToast('Whoops! Something went wrong.')}>
            {/* ... */}
        </ModalLink>
    );
}
```

:::

Then there are the `close` and `after-leave` events. The `close` event fires when the modal closes, and the `after-leave` event fires after the modal has been removed from the DOM.

> [!WARNING] ModalLink Events and Browser Navigation
> A modal that the Forward button reopens, or that a direct visit opened, isn't linked to a `ModalLink`. Closing such a modal doesn't trigger the `close` and `after-leave` events of the link that first opened it.

### Customizing

Like the `Modal` component, the `ModalLink` component accepts props to customize the behavior and style of the modal it opens. See [Configuration](/v4/configuration) for all available props.

## Programmatic Usage

Instead of using the `ModalLink` component, you may open a modal from your own code with the `visitModal` function:

::: code-group

```vue [Vue]
<script setup>
import { visitModal } from '@inertiaui/modal-vue'

function createUserModal() {
    visitModal('/users/create')
}
</script>

<template>
    <button @click="createUserModal">Create User</button>
</template>
```

```jsx [React]
import { visitModal } from '@inertiaui/modal-react'

export default function UserIndex() {
    function createUserModal() {
        visitModal('/users/create')
    }

    return (
        <button onClick={createUserModal}>Create User</button>
    );
}
```

:::

To open a [local modal](/v4/local-modals), prefix its name with a `#`:

```js
visitModal('#confirm-action')
```

The `visitModal` function accepts an object of options as its second argument:

```js
visitModal('/users/create', {
    method: 'post',
    data: { default_name: 'John Doe' },
    headers: { 'X-Header': 'Value' },
    queryStringArrayFormat: 'brackets',
    navigate: true,
    replace: false,
    progress: { delay: 250 },
    config: {
        slideover: true,
    },
    listeners: {},
    beforeClose: ({ reason, cancelable, cancel }) => {},
    onStart: () => console.log('Start visiting modal'),
    onSuccess: () => console.log('Modal visit successful'),
    onError: () => console.log('Modal visit failed'),
    onClose: () => console.log('Modal closed'),
    onAfterLeave: () => console.log('Modal removed from DOM'),
})
```

The `config` option customizes the behavior and style of the modal, and takes the props listed in [Configuration](/v4/configuration). The `queryStringArrayFormat` option may be `brackets` or `indices`. The other options are covered on their own pages: `navigate` in [Base Route / URL](/v4/base-route-url), `replace` in [Nested / Stacked Modals](/v4/nested-stacked-modals#replacing-a-modal), `listeners` in [Event Bus](/v4/event-bus), and `beforeClose` in [Close Modal](/v4/close-modal#before-close).

### The Modal Instance

The `visitModal` function returns a promise that resolves to the modal once it opens. The modal has the same properties and methods as the object the [`useModal`](/v4/modal-props#accessing-props-using-usemodal) function returns:

```js
const modal = await visitModal('/users/create')

modal.on('userCreated', (user) => console.log(user))
```

### Non-Modal Responses

The server may answer a modal request with a page that isn't a modal, such as the login page after the session expired. Inertia Modal then renders that page as a regular page, and the promise that `visitModal` returns rejects. Error responses go through Inertia's own error handling, like a regular visit.

### Prefetching Programmatically

To prefetch a modal from your own code, you may use the `prefetch` function. It accepts the `method`, `data`, `headers`, `queryStringArrayFormat`, and `cacheFor` options, plus the `onPrefetching` and `onPrefetched` callbacks:

::: code-group

```js [Vue]
import { prefetch } from '@inertiaui/modal-vue'

prefetch('/users/create', { cacheFor: 60000 })
```

```js [React]
import { prefetch } from '@inertiaui/modal-react'

prefetch('/users/create', { cacheFor: 60000 })
```

:::

A later `visitModal` call with the same method, URL, and data opens the prefetched modal without waiting for the server.
