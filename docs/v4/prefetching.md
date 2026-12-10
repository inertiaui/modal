# Prefetching and Instant Modals

A modal opens once the server responds to its request. To open modals faster, you may prefetch them before the user clicks, or open them at once with a loading panel. This page also covers the progress bar that shows while a modal request runs.

In the example below, the server takes a second to respond. The first link waits for it, the second link prefetches the modal while you hover it, and the third link opens an instant modal:

<LiveExample path="/products" :height="340" />

## Prefetching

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

### Cache Duration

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

### Cache Tags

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

### Prefetch Events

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

## Instant Modals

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

To open an instant modal from options you build on the server, as described in [Server-Side Configuration](/configuration#server-side-configuration), chain the `instant` method to a `ModalVisit`:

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

The user may close the loading panel like any modal, and the page that arrives later is then left out. A failed request closes the modal with the `error` [close reason](/close-modal#close-reasons). A response with a page that isn't a modal, such as the login page after the session expired, closes the modal and renders the page as usual. In both cases, the `error` event fires.

The loading panel shows a few pulsing lines in the styled modal. To show something else, see [Loading Panel](/configuration#loading-panel) in the configuration. The [headless entry](/headless-mode#headless-entry) has no loading panel of its own, so an instant modal opens there once its page arrives until you set one. A [`HeadlessModal`](/headless-mode#loading-state) receives a `loading` slot prop instead.

## Progress Bar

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

Passing `false` hides the progress bar for the link. To change the default for every modal, see [Progress Bar](/configuration#progress-bar) in the configuration.
