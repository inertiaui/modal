# Base Route / URL

By default, opening a modal doesn't change the URL. The page stays where it is, and the modal opens on top of it. You may also show the modal's own URL in the address bar while it's open, which has a few benefits:

* Users may bookmark the modal and share its URL with others.
* The modal becomes part of the browser history, so the back and forward buttons close and reopen it.
* The modal URL opens in a new tab, with the modal over the page it belongs to.
* With [server-side rendering](https://inertiajs.com/docs/v3/advanced/server-side-rendering), search engines may index the modal content.

## Define a Base Route

The base route is the page beneath the modal on a direct visit, such as a refresh, a bookmark, or a link from another site. To define it, return `Inertia::modal` from your controller instead of `Inertia::render`. It accepts the same arguments as `Inertia::render`, including `Arrayable` props, a `ProvidesInertiaProperties` class, and an enum as the component name:

```php
return Inertia::modal('Users/Edit', [
    'roles' => Role::pluck('name', 'id'),
    'user' => $user,
]);
```

Then chain the `baseRoute` method to set the base route. Like Laravel's `route` helper, it accepts the route parameters as its second argument:

```php
return Inertia::modal('Users/Edit', ['user' => $user])
    ->baseRoute('users.index');
```

To use a URL instead of a named route, you may use the `baseUrl` method:

```php
return Inertia::modal('Users/Edit', ['user' => $user])
    ->baseUrl('/users');
```

### How the Base URL Is Chosen

The base route only applies to direct visits. A modal you open from a page stays on top of that page, wherever the base route points. Inertia Modal picks the base URL in this order:

1. The page the modal opens from, or the page beneath the modals that are already open.
2. For a visit made by Inertia's router, such as a redirect to a modal route, the page the visit came from.
3. The URL you passed to `baseRoute` or `baseUrl`.

A URL from the browser only counts when it's on your app's own origin. The Referer header of a regular browser request, such as a link from another site, never counts as the base URL. A base URL that points to the modal itself is skipped as well.

## Open a Modal With Its URL

To show the modal URL in the address bar, add the `navigate` prop to the `ModalLink` component:

::: code-group

```vue [Vue]
<template>
    <ModalLink navigate href="/users/create">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink navigate href="/users/create">
            Create User
        </ModalLink>
    );
}
```

:::

The `visitModal` function accepts the same `navigate` option:

```js
visitModal('/users/create', { navigate: true })
```

### Configure Globally

Instead of adding the `navigate` prop to each `ModalLink`, you may turn it on for every modal with the `putConfig` function, like the other [configuration options](/v4/configuration#default-configuration):

::: code-group

```js [Vue]
import { putConfig } from '@inertiaui/modal-vue'

putConfig('navigate', true)
```

```js [React]
import { putConfig } from '@inertiaui/modal-react'

putConfig('navigate', true)
```

:::

## Browser History

Each modal you open with `navigate` gets its own history entry, so nested modals get one each. The Back button closes the top modal, and the Forward button opens it again, at any depth of the stack. The page beneath the modals keeps its state and doesn't remount while you move through these entries.

Closing a modal yourself returns to the history entry it was opened from, so Forward reopens it afterwards. A modal opened by a [direct visit](#direct-visits) has no such entry, so closing it replaces the current entry with the base URL instead of leaving your app.

### Visits From a Modal

An Inertia visit while modals are open, such as a form submission from a modal, decides what happens to the modals:

- A visit that lands back on the page beneath the modals keeps them open, such as a redirect back with validation errors.
- A visit to any other page closes every modal.

To close a modal once its form succeeds, redirect back with `closeModal`, as described in [Closing From the Server](/v4/close-modal#closing-from-the-server).

A visit from a `navigate` modal replaces the modal's history entry, so the Back button doesn't return to a form that was already submitted.

### Reloading the Page Beneath

While a modal URL shows in the address bar, the page beneath it still lives at its own URL. Partial reloads of that page, such as its [deferred props](https://inertiajs.com/docs/v3/data-props/deferred-props) and [polls](https://inertiajs.com/docs/v3/data-props/polling), go to the base URL, and the modal URL stays in the address bar.

## Redirecting Back

Requests made while modals are open carry the URL of the page beneath them. Inertia Modal uses it as the previous URL of the request, so `back()` and validation redirects return to the page beneath the modals instead of to the modal URL in the address bar:

```php
use App\Http\Requests\UpdateUserRequest;
use App\Models\User;

class UserController
{
    public function update(UpdateUserRequest $request, User $user)
    {
        $user->update($request->validated());

        return back();
    }
}
```

A previous URL on another origin is ignored.

## Direct Visits

A direct visit to a modal URL, such as a refresh, a bookmark, or a link from another site, renders the modal at once over a skeleton page. Inertia Modal then loads the base URL beneath it with a regular Inertia visit, while the modal URL stays in the address bar. The base route runs in its own request, with all of its middleware.

A base URL may itself be a modal route. That modal then opens beneath the first one, and its own base URL loads next. Inertia Modal follows this chain up to five levels deep, and stops early once it loops back to a URL it already opened.

A modal route without a base URL keeps the skeleton beneath the modal. Closing that modal visits the home page, `/`.

### Skeleton

The skeleton is the page that shows beneath the modal until the base page has loaded. The default skeleton is an empty screen, which the backdrop covers. To make the switch to the base page less visible, you may use a page component with your app's layout and an empty body, so the navigation is already in place. Pass the component to the `skeleton` option, before you call `createInertiaApp`:

<!-- TODO(adapter): confirm that the Vue skeleton option takes a component, and whether Vue's ModalRoot has a skeleton prop or slot. -->

::: code-group

```js [Vue]
import { putConfig } from '@inertiaui/modal-vue'
import AppSkeleton from './Layouts/AppSkeleton.vue'

putConfig('skeleton', AppSkeleton)
```

```jsx [React]
import { putConfig } from '@inertiaui/modal-react'
import AppSkeleton from './Layouts/AppSkeleton'

putConfig('skeleton', AppSkeleton)
```

:::

The skeleton renders as the page, so it receives the props of the modal page, including your shared data, and may use a layout like any other page. In React, you may also pass the component to the `skeleton` prop of the [`ModalRoot`](/v4/custom-app-mounting) component, which takes precedence over the option.
