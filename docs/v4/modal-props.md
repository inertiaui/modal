# Modal Props

Modals receive props like regular Inertia pages. For example, a route may return a modal for editing a user:

::: code-group

```php [Laravel PHP]
return Inertia::modal('Users/Edit', [
    'roles' => Role::pluck('name', 'id'),
    'user' => $user,
]);
```

```rust [Laravel Rust]
use inertiaui_modal::{Modal, modal};
use laravel::inertia::props;

use crate::models::{Role, User};

pub async fn edit(user: User) -> laravel::Result<Modal> {
    let roles = Role::all().await?;

    Ok(modal("Users/Edit", props! { roles, user }))
}
```

```go [Laravel Go]
package users

import (
	modal "github.com/inertiaui/modal/go"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Edit(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	roles, err := model.Query[models.Role]().OrderBy("name").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return modal.Render("Users/Edit", inertia.Props{
		"roles": roles,
		"user":  user,
	})
}
```

:::

The modal component then receives these props:

::: code-group

```vue [Vue]
<script setup>
defineProps({ roles: Object, user: Object })
</script>

<template>
    <Modal>
        <h1>Edit User {{ user.name }}</h1>
        <form>
            <!-- ... -->
        </form>
    </Modal>
</template>
```

```jsx [React]
export default function Edit({ roles, user }) {
    return (
        <Modal>
            <h1>Edit User {user.name}</h1>
            <form>
                {/* ... */}
            </form>
        </Modal>
    )
}
```

:::

`Inertia::modal` accepts everything `Inertia::render` accepts, such as `Arrayable` props, a class that implements `ProvidesInertiaProperties`, and an enum as the component name. Shared data from your `HandleInertiaRequests` middleware reaches the modal as well.

Inside a modal, Inertia's `usePage` function, and `$page` in Vue templates, return the page beneath the modals, not the modal itself. Read the modal's props from the component's props or from the `useModal` function instead.

## Accessing Props Using `useModal`

Instead of receiving the props from the modal component, a child component of the modal may read them with the `useModal` function:

::: code-group

```vue [Vue]
<script setup>
import { useModal } from '@inertiaui/modal-vue'

const { props } = useModal()
</script>

<template>
    <p>User Status: {{ props.user.status }}</p>
</template>
```

```jsx [React]
import { useModal } from '@inertiaui/modal-react'

export default function UserStatus() {
    const { props } = useModal()

    return (
        <p>User Status: {props.user.status}</p>
    )
}
```

:::

The `useModal` function works in every modal, including [local modals](/v4/local-modals), and in every component the modal renders. Outside a modal, it returns `null`. Besides `props`, the object it returns holds the modal's state and methods:

| Property | Description |
| --- | --- |
| `id` | The modal's unique ID |
| `name` | The name of a [local modal](/v4/local-modals), or `null` |
| `titleId` | The ID of the modal's [title](/v4/basic-usage#title-and-description), which names the dialog |
| `descriptionId` | The ID of the modal's description, which describes the dialog |
| `props` | The modal's props |
| `config` | The [configuration](/v4/configuration) of the modal |
| `index` | The modal's position in the stack |
| `isOpen` | Whether the modal is open |
| `onTopOfStack` | Whether the modal is the top modal |
| `shouldRender` | Whether the modal still renders, which stays `true` until it has left the stack |
| `loading` | Whether an [instant modal](/v4/prefetching#instant-modals) is still waiting for its page |
| `closed` | A promise that resolves once the modal closes, with the `reason` and the [result](/v4/close-modal#closing-with-a-result) it closed with |
| `portalContainer` | The element that [popovers and dropdowns](/v4/modal-layout#popovers-and-dropdowns) may render into |
| `close` | Function to [close](/v4/close-modal) the modal |
| `resolve` | Function to close the modal with a [result](/v4/close-modal#closing-with-a-result) for the code that opened it |
| `onBeforeClose` | Function to register a [before-close callback](/v4/close-modal#before-close) |
| `guard` | Function to protect [unsaved changes](/v4/close-modal#unsaved-changes) from closing the modal, leaving the page, and reloading |
| `emit` | Function to [emit an event](/v4/event-bus) to the page that opened the modal |
| `on` | Function to listen to an event |
| `off` | Function to stop listening to an event |
| `reload` | Function to [reload](/v4/reload-props) the modal's props |
| `poll` | Function to [poll](/v4/reload-props#polling) the modal's props |
| `getParentModal` | Function to get the modal beneath this one |
| `getChildModal` | Function to get the modal on top of this one |

In Vue, `props`, `config`, `index`, `isOpen`, `onTopOfStack`, `shouldRender`, `loading`, and `portalContainer` are computed refs, so they stay up to date, even after you destructure them. Read their `value` in your script, such as `modal.isOpen.value`. A template unwraps a ref you destructured, like `props` in the example above, but not a ref you read from the object. The `id`, `name`, `titleId`, and `descriptionId` properties are plain values.

The modal instance that [`visitModal`](/v4/programmatic-usage#the-modal-instance) resolves to has the same properties and methods. In Vue, its state values are plain values instead of computed refs.

### Effects in React

In React, `useModal` returns a new object whenever the modal changes, such as after a reload or once the modal starts closing. Components that read it then re-render with the new values. An effect with `modal` in its dependencies also runs again after each of these changes, so an effect that reloads the modal would reload it over and over. Depend on the modal's `id` instead, which stays the same while the modal is open:

```jsx
import { useModal } from '@inertiaui/modal-react'
import { useEffect } from 'react'

export default function TeamMembers() {
    const modal = useModal()

    useEffect(() => {
        modal.reload({ only: ['members'] })
    }, [modal.id])

    // ...
}
```

For the same reason, compare two modals by their `id` instead of comparing the objects themselves.
