---
title: Laravel Modals and Slideovers for Inertia.js
description: Inertia Modal opens any Laravel route in a modal or slideover. Stack modals, keep browser history, and close them from your controller, in Vue or React.
---

# Introduction

[Inertia Modal](https://inertiaui.com/inertia-modal) is part of [Inertia UI](https://inertiaui.com), a suite of packages designed for Laravel, Inertia.js, and Tailwind CSS. With Inertia Modal, your controllers render modals and slideovers the way they render pages. A form in a modal submits with Inertia's `useForm`, shows its validation errors in the modal, and closes the modal once the controller redirects with `closeModal()`. Modals stack on top of each other, and a modal may get its own URL, so the Back button closes it and a direct visit opens it over the page beneath.

<DemoMedia name="hero" alt="An Edit Member modal with a nested Change Role modal stacked on top of it, followed by an Invite slideover" />

Inertia Modal works with Laravel PHP, Laravel Rust, and Laravel Go, and all three use the same Vue and React components. The Laravel Rust crate and the Laravel Go module are in beta. See [Laravel PHP, Rust, and Go](/laravel-php-rust-and-go) for how the backends compare.

::: tip Version Compatibility
You are reading the docs for **Inertia Modal 4.x**, which requires **Inertia.js 3**. It's the only supported version, as older versions no longer receive bug fixes or security fixes. See [Requirements](/requirements) for the minimum adapter versions. To move an app from Inertia Modal 3.x, follow the [Upgrade Guide](/upgrade-guide).
:::

Inertia Modal includes:

- Components for Vue and React
- Support for Laravel PHP, Laravel Rust, and Laravel Go
- Zero backend configuration on Laravel PHP, one service provider on Laravel Rust, and one package on Laravel Go
- Modals and slideovers that look like the [Dialog and Sheet](/styling) of the Laravel starter kits
- [Direct visits](/base-route-url#direct-visits) to modal URLs, with the page beneath loaded under the modal
- [Browser history](/base-route-url#browser-history) for modals: Back closes the top modal and Forward reopens it
- [Nested and stacked modals](/nested-stacked-modals), or a modal that [replaces](/nested-stacked-modals#replacing-a-modal) the one beneath it
- [Closing modals from the server](/close-modal#closing-from-the-server) after a form submission, and [results](/close-modal#closing-with-a-result) for the code that opened them
- [Before-close callbacks](/close-modal#before-close) and [guards for unsaved changes](/close-modal#unsaved-changes) that may keep a modal open
- [Confirm and alert dialogs](/confirm-dialogs) in the look of your modals
- [Local modals](/local-modals) with props from the code that opens them
- [Reloading](/reload-props), [polling](/reload-props#polling), [deferred](/deferred-props), [load-when-visible](/load-when-visible), and [infinite scroll](/infinite-scroll) props in modals
- [Prefetching](/prefetching#prefetching) and [instant modals](/prefetching#instant-modals) for faster modal loading
- [Headless mode](/headless-mode)
- Native HTML dialog, with a [non-blocking mode](/configuration#blocking)
- [Bottom sheets](/configuration#sheet-below) and [swipe to close](/configuration#swipe-to-close) on touch screens
- [Theme tokens](/styling#theme-tokens) for colors, radius, shadow, padding, and widths
- Server-side rendering support
- [Assertions](/testing) for modal responses in your tests
- [TypeScript type definitions](/requirements#typescript-support)

## Example

The example below runs the Vue package in your browser. Edit a user to open a modal, or add one to open a slideover. The forms submit to a small stand-in for a Laravel app, so a validation error keeps the modal open and a successful save closes it:

<LiveExample path="/users" :height="400" />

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

Your routes and controllers stay the same. See [Basic Usage](/basic-usage) for everything the two components do.
