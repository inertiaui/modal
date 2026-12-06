# Basic Usage

As described in the [introduction](/v4/introduction), Inertia Modal has two main components: `Modal` and `ModalLink`. This page covers both components, and how to open a modal or a component from your own code.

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
- `close`: Triggered when the modal closes. It receives the `reason` and the `result` the modal closed with, as described in [Closing With a Result](/v4/close-modal#closing-with-a-result).
- `close-prevented`: Triggered when the `Esc` key or a click outside didn't close the modal. See [Prevented Closes](/v4/close-modal#prevented-closes).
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

You may add props to the `Modal` component to customize its behavior and style, such as `slideover` to open the page as a slideover. See [Configuration](/v4/configuration) for all available props.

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

`ModalTitle` renders an `h2`, and `ModalDescription` renders a `p` in the muted color of the `--color-iui-modal-muted-foreground` token. You may pass classes and other attributes to both. Each modal has one title and one description. Both components also work inside a [`HeadlessModal`](/v4/headless-mode#title-and-description).

### Header and Footer

By default, the screen around a modal scrolls, so a long form pushes its buttons out of view. To keep the header and the buttons in view, set the [`scroll`](/v4/configuration#scroll) prop to `inside` and pass the content of the header and footer separately. The modal then stays within the screen, and only the body between the header and footer scrolls. In Vue, use the `header` and `footer` slots. In React, use the `header` and `footer` props:

::: code-group

```vue [Vue]
<script setup>
import { Modal, ModalDescription, ModalTitle } from '@inertiaui/modal-vue'
</script>

<template>
    <Modal scroll="inside">
        <template #header>
            <ModalTitle>Edit Profile</ModalTitle>
            <ModalDescription>Change your contact details.</ModalDescription>
        </template>

        <form id="profile-form" @submit.prevent="submit">
            <!-- Many form fields -->
        </form>

        <template #footer="{ close }">
            <button type="button" @click="close">Cancel</button>
            <button type="submit" form="profile-form">Save</button>
        </template>
    </Modal>
</template>
```

```jsx [React]
import { Modal, ModalDescription, ModalTitle } from '@inertiaui/modal-react'

export default function EditProfileModal() {
    return (
        <Modal
            scroll="inside"
            header={
                <>
                    <ModalTitle>Edit Profile</ModalTitle>
                    <ModalDescription>Change your contact details.</ModalDescription>
                </>
            }
            footer={({ close }) => (
                <>
                    <button type="button" onClick={close}>Cancel</button>
                    <button type="submit" form="profile-form">Save</button>
                </>
            )}
        >
            <form id="profile-form" onSubmit={submit}>
                {/* Many form fields */}
            </form>
        </Modal>
    )
}
```

:::

The footer sits outside the form, so the example gives the form an `id` and points the submit button to it with the `form` attribute.

The `header` and `footer` slots receive the same props as the default slot. In React, the `header` and `footer` props accept an element or a function that receives the render props. The header looks like the DialogHeader of the starter kits and the footer like the DialogFooter, or like the SheetHeader and SheetFooter in a slideover. The `title` and `description` props render in the same header, above the `header` slot.

Slideovers scroll inside by default, so their header and footer stay in view without the `scroll` prop. You may also use the header and footer with `scroll` set to `outside`, such as for their look alone. The `ModalHeader` and `ModalFooter` components render the same look anywhere in the default slot, but they scroll along with the body.

### Popovers and Dropdowns

A blocking modal uses the native `<dialog>` element, which the browser shows above the rest of the page. A popover, dropdown, or select that renders its content into `body`, as the shadcn/ui components of the Laravel starter kits do, then ends up behind the modal. To show it above the modal, render it into the modal's portal container instead. The `portalContainer` property of the [`useModal`](/v4/modal-props#accessing-props-using-usemodal) function holds that element:

::: code-group

```vue [Vue]
<script setup>
import { useModal } from '@inertiaui/modal-vue'
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui'

const modal = useModal()
</script>

<template>
    <PopoverRoot>
        <PopoverTrigger>Choose a role</PopoverTrigger>
        <PopoverPortal :to="modal?.portalContainer.value ?? 'body'">
            <PopoverContent>
                <!-- ... -->
            </PopoverContent>
        </PopoverPortal>
    </PopoverRoot>
</template>
```

```jsx [React]
import { useModal } from '@inertiaui/modal-react'
import * as Popover from '@radix-ui/react-popover'

export default function RoleSelect() {
    const modal = useModal()

    return (
        <Popover.Root>
            <Popover.Trigger>Choose a role</Popover.Trigger>
            <Popover.Portal container={modal?.portalContainer}>
                <Popover.Content>{/* ... */}</Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    )
}
```

:::

In Vue, `portalContainer` is a computed ref, so the template reads its `value`. Outside a modal, `useModal` returns `null`, so the popover renders into `body` as usual. Clicks inside the portal container don't count as clicks outside the modal.

The shadcn/ui components of the starter kits render their portal themselves, so read the container in the component that renders it. For a select, that is `SelectContent`, in `resources/js/components/ui/select/SelectContent.vue` of the Vue starter kit and `resources/js/components/ui/select.tsx` of the React starter kit:

::: code-group

```vue [Vue]
<script setup lang="ts">
import { useModal } from '@inertiaui/modal-vue' // [!code ++]

// ...

const modal = useModal() // [!code ++]
</script>

<template>
    <SelectPortal> <!-- [!code --] -->
    <SelectPortal :to="modal?.portalContainer.value ?? 'body'"> <!-- [!code ++] -->
        <!-- ... -->
    </SelectPortal>
</template>
```

```tsx [React]
import { useModal } from '@inertiaui/modal-react' // [!code ++]

function SelectContent({ className, children, position = 'popper', ...props }) {
    const modal = useModal() // [!code ++]

    return (
        <SelectPrimitive.Portal> // [!code --]
        <SelectPrimitive.Portal container={modal?.portalContainer}> // [!code ++]
            {/* ... */}
        </SelectPrimitive.Portal>
    )
}
```

:::

Make the same change to `DropdownMenuContent` and `TooltipContent`, and to any popover you add.

### Elements Outside the Panel

Some components render outside the modal's panel on their own, such as the toasts of a notification library or the calendar of a date picker. A click on them would then count as a click outside the modal and close it. To prevent this, add the `data-inertiaui-portal` attribute to the element they render into, or to the element itself. Clicks inside any element with this attribute don't count as clicks outside the modal:

```html
<div data-inertiaui-portal>
    <!-- The toasts of your notification library -->
</div>
```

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

A click with a modifier key or the middle mouse button leaves a `ModalLink` to the browser, like a regular link, so Cmd-click and Ctrl-click open its URL in a new tab. The new tab loads the URL as a [direct visit](/v4/base-route-url#direct-visits), so the modal opens there over its base page. A link with a `target` other than `_self` opens its URL as well. A `ModalLink` [rendered as a button](#custom-tag), one with a `method` other than `GET`, and one that opens a [local modal](/v4/local-modals) have no URL the browser may open, so they open the modal on a modifier click too.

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

### Prefetching

To load a modal before the user clicks its link, you may use the `prefetch` prop. Opening a prefetched modal doesn't wait for the server. The prop accepts the following values:

- `true`: Shorthand for `hover`.
- `hover`: Prefetch when the user hovers over the link for 75 milliseconds, which skips accidental hovers.
- `click`: Prefetch on mousedown, right before the click registers.
- `mount`: Prefetch as soon as the component mounts.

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
    )
}
```

:::

#### Cache Duration

Prefetched modals stay cached for 30 seconds by default. You may change this with the `cache-for` prop, as a number of milliseconds or a duration such as `'30s'` or `'1m'`:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" prefetch="hover" cache-for="1m">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" prefetch="hover" cacheFor="1m">
            Create User
        </ModalLink>
    )
}
```

:::

You may also pass two durations. The cached modal is fresh until the first one passes. After that, and until the second one passes, opening the modal shows the cached version at once and reloads its props in the background:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" prefetch="hover" :cache-for="['30s', '5m']">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" prefetch="hover" cacheFor={['30s', '5m']}>
            Create User
        </ModalLink>
    )
}
```

:::

#### Cache Tags

To flush cached modals once their data changes, you may tag them with the `cache-tags` prop. It accepts a tag or an array of tags:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" prefetch="hover" cache-tags="users">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" prefetch="hover" cacheTags="users">
            Create User
        </ModalLink>
    )
}
```

:::

A visit with Inertia's `invalidateCacheTags` option flushes the modals with those tags once it completes:

```js
// form is a useForm() instance...

form.post('/users', { invalidateCacheTags: ['users'] })
```

You may also flush them yourself with the `flushPrefetchedModals` function. Called without tags, it flushes every prefetched modal:

::: code-group

```js [Vue]
import { flushPrefetchedModals } from '@inertiaui/modal-vue'

flushPrefetchedModals('users')
```

```js [React]
import { flushPrefetchedModals } from '@inertiaui/modal-react'

flushPrefetchedModals('users')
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
    )
}
```

:::

### Progress Bar

Inertia's progress bar shows once a modal request takes longer than 250 milliseconds. To change the delay of one link, you may pass the `progress` prop:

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
    )
}
```

:::

Passing `false` hides the progress bar for the link. To change the default for every modal, see [Progress Bar](/v4/configuration#progress-bar) in the configuration.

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

### Instant Modals

A modal opens once the server responds to its request. To open it at once instead, you may add the `instant` prop. The modal then opens on click with a loading panel, and shows the page in its place once the response arrives:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" instant max-width="2xl">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" instant maxWidth="2xl">
            Create User
        </ModalLink>
    )
}
```

:::

While it loads, the modal only knows the props of the `ModalLink`, not the ones the page's `Modal` component declares. Set the size and type on the link, such as `max-width` or `slideover`, so the loading panel already has the size of the page that replaces it. The loading panel takes the place of the progress bar, unless you pass the `progress` prop yourself.

To open an instant modal from options you build on the server, as described in [Server-Side Configuration](/v4/configuration#server-side-configuration), chain the `instant` method to a `ModalVisit`:

::: code-group

```php [Laravel PHP]
use InertiaUI\Modal\ModalConfig;
use InertiaUI\Modal\ModalVisit;

$visit = ModalVisit::make()
    ->instant()
    ->config(ModalConfig::make()->maxWidth('2xl'));
```

```rust [Laravel Rust]
use inertiaui_modal::{ModalConfig, ModalVisit};

let visit = ModalVisit::new()
    .instant(true)
    .config(ModalConfig::new().max_width("2xl"));
```

```go [Laravel Go]
# import modal "github.com/inertiaui/modal/go"
#
# func _() {
visit := modal.NewVisit().
	Instant().
	Config(modal.NewConfig().MaxWidth("2xl"))
# 	_ = visit
# }
```

:::

The user may close the loading panel like any modal, and the page that arrives later is then left out. A failed request closes the modal with the `error` [close reason](/v4/close-modal#close-reasons). A response with a page that isn't a modal, such as the login page after the session expired, closes the modal and renders the page as usual. In both cases, the `error` event fires.

The loading panel shows a few pulsing lines in the styled modal. To show something else, see [Loading Panel](/v4/configuration#loading-panel) in the configuration. A [`HeadlessModal`](/v4/headless-mode#loading-state) receives a `loading` slot prop instead.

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

The `after-enter` event fires once the modal has finished its enter animation, the `close` event fires when the modal closes, and the `after-leave` event fires after the modal has been removed from the DOM. The `close` event receives the `reason` and the `result` the modal closed with, so a modal may [hand a value back](/v4/close-modal#closing-with-a-result) to the page or the modal that opened it. The `close-prevented` event fires when the `Esc` key or a click outside didn't close the modal, as described in [Prevented Closes](/v4/close-modal#prevented-closes):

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
    )
}
```

:::

To open a [local modal](/v4/local-modals), prefix its name with a `#`:

```js
visitModal('#confirm-action')
```

### Opening a Component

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

The code that opens it may then wait for the [result](/v4/close-modal#closing-with-a-result) the modal closes with:

```js
import ConfirmDelete from './ConfirmDelete.vue'

const modal = await visitModal(ConfirmDelete, { props: { name: user.name } })
const { result } = await modal.closed

if (result) {
    router.delete(`/users/${user.id}`)
}
```

A component modal stacks on other modals, may [replace](/v4/nested-stacked-modals#replacing-a-modal) the top modal, runs [before-close callbacks](/v4/close-modal#before-close), and emits events like a modal from a URL. It renders inside Inertia's app, so it reaches the providers and plugins around the app. The [`useModal`](/v4/modal-props#accessing-props-using-usemodal) function works in the components inside it. A component modal has no URL, so the `navigate` option and the request options don't apply to it.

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

The `config` option customizes the behavior and style of the modal, and takes the props listed in [Configuration](/v4/configuration). The `queryStringArrayFormat` option may be `brackets` or `indices`. The `instant` option opens the modal at once with a loading panel, like the [`instant`](#instant-modals) prop of the `ModalLink` component. The other options are covered on their own pages: `navigate` in [Base Route / URL](/v4/base-route-url), `replace` in [Nested / Stacked Modals](/v4/nested-stacked-modals#replacing-a-modal), `listeners` in [Event Bus](/v4/event-bus), and `beforeClose`, `onClose`, and `onClosePrevented` in [Close Modal](/v4/close-modal).

### The Modal Instance

The `visitModal` function returns a promise that resolves to the modal once it opens. The modal has the same properties and methods as the object the [`useModal`](/v4/modal-props#accessing-props-using-usemodal) function returns, though in Vue its state values are plain values instead of computed refs:

```js
const modal = await visitModal('/users/create')

modal.on('userCreated', (user) => console.log(user))
```

Its `closed` property is a promise that resolves once the modal closes, with the `reason` and the `result` it closed with. See [Closing With a Result](/v4/close-modal#closing-with-a-result) for more. For an [instant modal](#instant-modals), `visitModal` resolves to the modal once its page shows, or to the closed modal once the user closes it before that.

### Non-Modal Responses

A modal route may return `Inertia::render` instead of `Inertia::modal`. Its page still opens as a modal, without a [base route](/v4/base-route-url) for direct visits. A modal request that the server redirects to another page, such as the login page after the session expired, renders that page as a regular page instead, and the promise that `visitModal` returns rejects. Error responses go through Inertia's own error handling, like a regular visit.

### Prefetching Programmatically

To prefetch a modal from your own code, you may use the `prefetch` function. It accepts the `method`, `data`, `headers`, `queryStringArrayFormat`, `cacheFor`, and `cacheTags` options, plus the `onPrefetching` and `onPrefetched` callbacks:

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

### The Modal Stack

The `useModalStack` function gives any component access to the open modals. It needs no provider, and returns the modals from bottom to top as `stack`, together with the `visitModal`, `prefetch`, `flushPrefetchedModals`, and `closeAll` functions:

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

The `closeAll` function closes every modal, top first, and runs their [before-close callbacks](/v4/close-modal#before-close). To skip the callbacks and the leave transitions, pass `true`:

```js
closeAll(true)
```
