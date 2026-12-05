# Introduction

Inertia Modal is part of [Inertia UI](https://inertiaui.com), a suite of packages designed for Laravel, Inertia.js, and Tailwind CSS. With Inertia Modal, you may open any route in a modal or slideover without changing your existing routes or controllers.

Inertia Modal works with Laravel PHP and Laravel Rust, and both use the same Vue and React components. The Laravel Rust crate is in beta. See [Laravel PHP and Laravel Rust](/v4/laravel-php-and-laravel-rust) for how the two backends compare.

::: tip Version Compatibility
You are reading the docs for **Inertia Modal 4.x**, which requires **Inertia.js 3.11** or later. See [Requirements](/v4/requirements) for details. To move an app from Inertia Modal 3.x, follow the [Upgrade Guide](/v4/upgrade-guide).
:::

Here's a summary of the features:

- Supports React and Vue
- Supports Laravel PHP and Laravel Rust
- Zero backend configuration on Laravel PHP, and one service provider on Laravel Rust
- Modals and slideovers that look like the Laravel starter kits' dialogs and sheets
- Direct visits to modal URLs, with the page beneath loaded under the modal
- Browser history for modals: Back closes the top modal and Forward reopens it
- Nested and stacked modals, or a modal that replaces the one beneath it
- Closing modals from the server after a form submission
- Before-close callbacks that may keep a modal open
- Local modals with prop passing
- Reloading, polling, deferred, load-when-visible, and infinite scroll props in modals
- Prefetching for faster modal loading
- Headless mode
- Native HTML dialog, with a non-blocking mode
- Theme tokens for colors, radius, shadow, padding, and widths
- Server-side rendering support
- TypeScript type definitions

## Example

The package comes with two main components: `Modal` and `ModalLink`. `ModalLink` works like Inertia's [built-in `Link` component](https://inertiajs.com/links), but it opens the linked route in a modal instead of visiting it as a page. To open a link in a modal, replace `Link` with `ModalLink`:

```vue
<script setup>
import { ModalLink } from '@inertiaui/modal-vue'
</script>

<template>
    <ModalLink href="/users/create">Create User</ModalLink>
</template>
```

The page you linked to may then use the `Modal` component to wrap its content in a modal:

```vue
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

That's it! Your routes and controllers stay the same.
