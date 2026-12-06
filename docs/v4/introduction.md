# Introduction

Inertia Modal is part of [Inertia UI](https://inertiaui.com), a suite of packages designed for Laravel, Inertia.js, and Tailwind CSS. With Inertia Modal, you may open any route in a modal or slideover without changing your existing routes or controllers.

Inertia Modal works with Laravel PHP, Laravel Rust, and Laravel Go, and all three use the same Vue and React components. The Laravel Rust crate and the Laravel Go module are in beta. See [Laravel PHP, Rust, and Go](/v4/laravel-php-rust-and-go) for how the backends compare.

::: tip Version Compatibility
You are reading the docs for **Inertia Modal 4.x**, which requires **Inertia.js 3.11** or later. See [Requirements](/v4/requirements) for details. To move an app from Inertia Modal 3.x, follow the [Upgrade Guide](/v4/upgrade-guide).
:::

Inertia Modal includes:

- Components for Vue and React
- Support for Laravel PHP, Laravel Rust, and Laravel Go
- Zero backend configuration on Laravel PHP, one service provider on Laravel Rust, and one package on Laravel Go
- Modals and slideovers that look like the [Dialog and Sheet](/v4/styling) of the Laravel starter kits
- [Direct visits](/v4/base-route-url#direct-visits) to modal URLs, with the page beneath loaded under the modal
- [Browser history](/v4/base-route-url#browser-history) for modals: Back closes the top modal and Forward reopens it
- [Nested and stacked modals](/v4/nested-stacked-modals), or a modal that [replaces](/v4/nested-stacked-modals#replacing-a-modal) the one beneath it
- [Closing modals from the server](/v4/close-modal#closing-from-the-server) after a form submission, and [results](/v4/close-modal#closing-with-a-result) for the code that opened them
- [Before-close callbacks](/v4/close-modal#before-close) and [guards for unsaved changes](/v4/close-modal#unsaved-changes) that may keep a modal open
- [Confirm and alert dialogs](/v4/confirm-dialogs) in the look of your modals
- [Local modals](/v4/local-modals) with props from the code that opens them
- [Reloading](/v4/reload-props), [polling](/v4/reload-props#polling), [deferred](/v4/deferred-props), [load-when-visible](/v4/load-when-visible), and [infinite scroll](/v4/infinite-scroll) props in modals
- [Prefetching](/v4/prefetching#prefetching) and [instant modals](/v4/prefetching#instant-modals) for faster modal loading
- [Headless mode](/v4/headless-mode)
- Native HTML dialog, with a [non-blocking mode](/v4/configuration#blocking)
- [Bottom sheets](/v4/configuration#sheet-below) and [swipe to close](/v4/configuration#swipe-to-close) on touch screens
- [Theme tokens](/v4/styling#theme-tokens) for colors, radius, shadow, padding, and widths
- Server-side rendering support
- [Assertions](/v4/testing) for modal responses in your tests
- [TypeScript type definitions](/v4/requirements#typescript-support)

## Example

The package comes with two main components: `Modal` and `ModalLink`. `ModalLink` works like Inertia's [built-in `Link` component](https://inertiajs.com/links), but it opens the linked route in a modal instead of visiting it as a page. To open a link in a modal, replace `Link` with `ModalLink`:

::: code-group

```vue [Vue]
<script setup>
import { ModalLink } from '@inertiaui/modal-vue'
</script>

<template>
    <ModalLink href="/users/create">Create User</ModalLink>
</template>
```

```jsx [React]
import { ModalLink } from '@inertiaui/modal-react'

export default function UserIndex() {
    return <ModalLink href="/users/create">Create User</ModalLink>
}
```

:::

The page you linked to may then use the `Modal` component to wrap its content in a modal:

::: code-group

```vue [Vue]
<script setup>
import { Modal } from '@inertiaui/modal-vue'
</script>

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
import { Modal } from '@inertiaui/modal-react'

export default function CreateUser() {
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

Your routes and controllers stay the same. See [Basic Usage](/v4/basic-usage) for everything the two components do.
