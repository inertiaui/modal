# Basic Usage

As described in the [introduction](/introduction), Inertia Modal has two main components: `Modal` and `ModalLink`. This page covers both components, and how to open a modal from your own code.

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
    )
}
```

:::

### `Modal` Events

The `Modal` component emits several events that you may listen to:

- `after-enter`: Triggered once the modal has finished its enter animation.
- `after-leave`: Triggered after the modal has been removed from the DOM.
- `blur`: Triggered when the modal loses focus because another modal opened on top of it.
- `close`: Triggered when the modal closes. It receives the `reason` and the `result` the modal closed with, as described in [Closing With a Result](/close-modal#closing-with-a-result).
- `close-prevented`: Triggered when the `Esc` key or a click outside didn't close the modal. See [Prevented Closes](/close-modal#prevented-closes).
- `focus`: Triggered when the modal gains focus because the modal on top of it closed.
- `success`: Triggered when the modal has been fetched and opened.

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
    )
}
```

:::

### Customizing the Modal

You may add props to the `Modal` component to customize its behavior and style, such as `slideover` to open the page as a slideover. See [Configuration](/configuration) for all available props.

To keep a header and footer in view while the body scrolls, or to show popovers and dropdowns inside a modal, see [Modal Layout](/modal-layout).

### Title and Description

Screen readers announce a dialog by its name and description. You may pass a `title` and a `description` to the `Modal` component, which renders them in a header at the top of the modal, in the look of the Dialog of the Laravel starter kits:

::: code-group

```vue [Vue]
<template>
    <Modal title="Edit User" description="Change the name and email address of the user.">
        <form>
            <!-- Form fields -->
        </form>
    </Modal>
</template>
```

```jsx [React]
export default function EditUserModal() {
    return (
        <Modal title="Edit User" description="Change the name and email address of the user.">
            <form>
                {/* Form fields */}
            </form>
        </Modal>
    )
}
```

:::

The `aria-labelledby` and `aria-describedby` attributes of the dialog point to the title and description, so screen readers announce them once the modal opens.

To render the title and description yourself, such as with a badge next to the title, you may use the `ModalTitle` and `ModalDescription` components. They may sit anywhere in the modal, and they name and describe the dialog the same way:

::: code-group

```vue [Vue]
<script setup>
import { Modal, ModalDescription, ModalTitle } from '@inertiaui/modal-vue'
</script>

<template>
    <Modal>
        <ModalTitle>Edit User <span class="badge">Admin</span></ModalTitle>
        <ModalDescription>Change the name and email address of the user.</ModalDescription>
        <!-- ... -->
    </Modal>
</template>
```

```jsx [React]
import { Modal, ModalDescription, ModalTitle } from '@inertiaui/modal-react'

export default function EditUserModal() {
    return (
        <Modal>
            <ModalTitle>Edit User <span className="badge">Admin</span></ModalTitle>
            <ModalDescription>Change the name and email address of the user.</ModalDescription>
            {/* ... */}
        </Modal>
    )
}
```

:::

`ModalTitle` renders an `h2`, and `ModalDescription` renders a `p` in the muted color of the `--color-iui-modal-muted-foreground` token. You may pass classes and other attributes to both. Each modal has one title and one description. Both components also work inside a [`HeadlessModal`](/headless-mode#title-and-description).

## `ModalLink` Component

The `ModalLink` component works like Inertia's [built-in `Link` component](https://inertiajs.com/links), but opens the linked route in a modal. It renders an `<a>` element with the given `href`:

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
    )
}
```

:::

A click with a modifier key or the middle mouse button leaves a `ModalLink` to the browser, like a regular link, so Cmd-click and Ctrl-click open its URL in a new tab. The new tab loads the URL as a [direct visit](/base-route-url#direct-visits), so the modal opens there over its base page. A link with a `target` other than `_self` opens its URL as well. A `ModalLink` [rendered as a button](#custom-tag), one with a `method` other than `GET`, and one that opens a [local modal](/local-modals) have no URL the browser may open, so they open the modal on a modifier click too.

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
    )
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
    )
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
    )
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

The component receives each slot you pass to the `ModalLink`, including named slots. Each slot receives the slot props the component passes to it, plus the `loading` slot prop described in [Loading State](#loading-state).

### Loading State

To show a loading state while the modal request runs, you may use the `loading` slot prop of the `ModalLink` component:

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
    )
}
```

:::

### `ModalLink` Events

You may also listen to the events of the `ModalLink` component. The `start` and `success` events fire when the modal request starts and once the modal opens:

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
    )
}
```

:::

The `error` event fires when the modal request fails, or when the server redirects it to a page that isn't a modal:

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
    )
}
```

:::

The `after-enter` event fires once the modal has finished its enter animation, the `close` event fires when the modal closes, and the `after-leave` event fires after the modal has been removed from the DOM. The `close` event receives the `reason` and the `result` the modal closed with, so a modal may [hand a value back](/close-modal#closing-with-a-result) to the page or the modal that opened it. The `close-prevented` event fires when the `Esc` key or a click outside didn't close the modal, as described in [Prevented Closes](/close-modal#prevented-closes):

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/reports/sales" @after-enter="drawChart">
        <!-- ... -->
    </ModalLink>
</template>
```

```jsx [React]
export default function ReportIndex() {
    return (
        <ModalLink href="/reports/sales" onAfterEnter={() => drawChart()}>
            {/* ... */}
        </ModalLink>
    )
}
```

:::

> [!WARNING] ModalLink Events and Browser Navigation
> A modal that the Forward button reopens, or that a direct visit opened, isn't linked to a `ModalLink`. Such a modal doesn't trigger the `after-enter`, `close`, and `after-leave` events of the link that first opened it.

### Customizing

Like the `Modal` component, the `ModalLink` component accepts props to customize the behavior and style of the modal it opens. See [Configuration](/configuration) for all available props.

To load a modal before the user clicks its link, or to open it at once with a loading panel, see [Prefetching and Instant Modals](/prefetching).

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
    )
}
```

:::

To open a [local modal](/local-modals), prefix its name with a `#`:

```js
visitModal('#confirm-action')
```

The `visitModal` function also opens components, accepts options for the visit, and resolves to the modal it opens. See [Programmatic Usage](/programmatic-usage) for these and for the modal stack.
