# Close Modal

Modals and slideovers close in several ways: through the close button, the `Esc` key, a click outside the modal, the browser's Back button, your own code, or an instruction from the server. This page covers each of them, how to keep a modal open with a before-close callback, and how a modal lets the user know that it stays open.

## Closing From the Client

Both the modal and the slideover have a close button by default. You may hide it with the `close-button` prop, as documented in [Configuration](/v4/configuration#close-button). To close the modal from your own button, use the `close` slot prop of the `Modal` component:

::: code-group

```vue [Vue]
<template>
    <Modal v-slot="{ close }">
        <button type="button" @click="close">Close</button>
    </Modal>
</template>
```

```jsx [React]
export default function MyModal() {
    return (
        <Modal>
            {({ close }) => (
                <button type="button" onClick={close}>Close</button>
            )}
        </Modal>
    );
}
```

:::

Alternatively, you may use the `ref` attribute to get a reference to the modal component and call its `close` method:

::: code-group

```vue [Vue]
<script setup>
import { ref } from 'vue'

const modalRef = ref(null)

function closeModal() {
    modalRef.value.close()
}
</script>

<template>
    <Modal ref="modalRef">
        <!-- ... -->
    </Modal>
</template>
```

```jsx [React]
import { useRef } from 'react'

export default function MyModal() {
    const modalRef = useRef(null)

    function closeModal() {
        modalRef.current.close()
    }

    return (
        <Modal ref={modalRef}>
            {/* ... */}
        </Modal>
    );
}
```

:::

A child component of the modal may also close it with the `close` method of the [`useModal`](/v4/modal-props#accessing-props-using-usemodal) function.

Closing a modal also closes the modals stacked on top of it, starting with the top one. The `close` method returns a promise that resolves to `false` when a [before-close callback](#before-close) kept one of them open.

## Closing From the Server

A form in a modal usually submits with Inertia's [form helper](https://inertiajs.com/docs/v3/the-basics/forms) and redirects back. A redirect back to the page beneath the modals keeps them open, so validation errors show in the modal. A redirect to the URL of the top modal keeps it open as well, and refreshes its props. To close the modal once the form succeeds, chain the `closeModal` method to the redirect. On Laravel Rust, import the `CloseModal` trait and chain its `close_modal` method:

::: code-group

```php [Laravel PHP]
use App\Http\Requests\StoreRoleRequest;
use App\Models\Role;

class RoleController
{
    public function store(StoreRoleRequest $request)
    {
        Role::create($request->validated());

        return back()->closeModal();
    }
}
```

```rust [Laravel Rust]
use inertiaui_modal::CloseModal;
use laravel::model::create;
use laravel::prelude::*;

use crate::models::Role;

#[laravel::input(fills = Role)]
#[validate(authenticated)]
pub struct NewRole {
    #[validate(required)]
    pub name: String,
}

pub async fn store(Valid(input): Valid<NewRole>) -> laravel::Result<Redirect> {
    create!(Role { ..input }).await?;

    Ok(Redirect::back().close_modal())
}
```

:::

The `closeModal` method closes the top modal, so a parent modal beneath it stays open. To close every modal, pass `all: true`, or chain the `close_all_modals` method on Laravel Rust:

::: code-group

```php [Laravel PHP]
return back()->closeModal(all: true);
```

```rust [Laravel Rust]
# use inertiaui_modal::CloseModal;
# use laravel::http::Redirect;
# let _: Redirect =
Redirect::back().close_all_modals()
# ;
```

:::

The redirect keeps working like any other redirect, so you may chain methods such as `with` to flash a message to the page.

### Closing From Other Code

To close modals from code that doesn't build the redirect, such as an action class, you may call the `Inertia::closeModal` method. It accepts the same `all` argument. On Laravel Rust, call the `close_modal` or `close_all_modals` function:

::: code-group

```php [Laravel PHP]
use App\Models\Role;
use Inertia\Inertia;

class CreateRole
{
    public function handle(array $attributes): Role
    {
        $role = Role::create($attributes);

        Inertia::closeModal();

        return $role;
    }
}
```

```rust [Laravel Rust]
use laravel::model::create;

use crate::models::Role;

pub async fn create_role(name: &str) -> laravel::Result<Role> {
    let role = create!(Role { name }).await?;

    inertiaui_modal::close_modal()?;

    Ok(role)
}
```

:::

These methods and functions send the instruction as [Inertia flash data](https://inertiajs.com/docs/v3/data-props/flash-data), so it reaches the browser with the next Inertia page response, such as the page a redirect leads to.

## Before Close

To keep a modal open, such as when a form has unsaved changes, you may register a before-close callback with the `onBeforeClose` method of the [`useModal`](/v4/modal-props#accessing-props-using-usemodal) function. The callback receives an event with the `reason` the modal is closing, a `cancelable` flag, and a `cancel` function. Returning `false` or calling `cancel` keeps the modal open:

::: code-group

```vue [Vue]
<script setup>
import { Modal, useModal } from '@inertiaui/modal-vue'
import { useForm } from '@inertiajs/vue3'

const modal = useModal()
const form = useForm({ name: '' })

modal.onBeforeClose(({ cancelable, cancel }) => {
    if (cancelable && form.isDirty && !confirm('Discard your changes?')) {
        cancel()
    }
})
</script>

<template>
    <Modal>
        <!-- ... -->
    </Modal>
</template>
```

```jsx [React]
import { Modal, useModal } from '@inertiaui/modal-react'
import { useForm } from '@inertiajs/react'
import { useEffect } from 'react'

export default function CreateRole() {
    const modal = useModal()
    const form = useForm({ name: '' })

    useEffect(
        () =>
            modal.onBeforeClose(({ cancelable, cancel }) => {
                if (cancelable && form.isDirty && !confirm('Discard your changes?')) {
                    cancel()
                }
            }),
        [modal, form.isDirty],
    )

    return (
        <Modal>
            {/* ... */}
        </Modal>
    );
}
```

:::

The `onBeforeClose` method returns a function that removes the callback again, which React's `useEffect` calls before the effect runs again and when the component unmounts. The effect runs again whenever the form or the modal changes, which only swaps the callback for a new one. See [Effects in React](/v4/modal-props#effects-in-react) for effects that reload the modal. The callback may also return a promise, such as one from your own confirmation dialog. The modal then waits for the promise before it closes, and stays open once it resolves to `false`.

The page that opens the modal may pass a callback as well, with the `before-close` prop of the `ModalLink` component, or `beforeClose` in React:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/roles/create" :before-close="({ reason }) => reason !== 'outside'">
        Add Role
    </ModalLink>
</template>
```

```jsx [React]
export default function EditUser() {
    return (
        <ModalLink href="/roles/create" beforeClose={({ reason }) => reason !== 'outside'}>
            Add Role
        </ModalLink>
    );
}
```

:::

The `visitModal` function accepts the same callback in its `beforeClose` option:

```js
visitModal('/roles/create', {
    beforeClose: ({ reason }) => reason !== 'outside',
})
```

### Close Reasons

The `reason` of the event is one of the following values:

| Reason | Description |
| --- | --- |
| `escape` | The user pressed the `Esc` key. |
| `outside` | The user clicked outside the modal. |
| `close-button` | The user clicked the close button. |
| `back` | The user went back in the browser history. |
| `navigation` | A visit went to another page than the one beneath the modals. |
| `server` | The server closed the modal with `closeModal`. |
| `replace` | Another modal [replaced](/v4/nested-stacked-modals#replacing-a-modal) this modal. |
| `programmatic` | Your code called the `close` method. |

A modal always closes for the `back`, `navigation`, `server`, and `replace` reasons. The `cancelable` flag is `false` for them, and calling `cancel` has no effect. The callbacks still run, so you may use them to clean up.

Closing a modal asks the modals stacked on it first, with the same reason. A child modal that stays open keeps its parent open as well.

## Prevented Closes

A modal may stay open when the user presses the `Esc` key or clicks outside it: the [`closeExplicitly`](/v4/configuration#close-explicitly), [`closeOnEscape`](/v4/configuration#close-on-escape), and [`closeOnClickOutside`](/v4/configuration#close-on-click-outside) options turn them off, and a [before-close callback](#before-close) may cancel the close. So the user sees that the modal stays open on purpose, its panel then pulses briefly, like the static backdrop of a Bootstrap modal.

The modal also emits a `close-prevented` event, which you may listen to on the `ModalLink`, `Modal`, and `HeadlessModal` components, such as to explain why the modal stays open:

::: code-group

```vue [Vue]
<template>
    <ModalLink
        href="/roles/create"
        :close-explicitly="true"
        @close-prevented="toast('Save or cancel the role first.')"
    >
        Add Role
    </ModalLink>
</template>
```

```jsx [React]
export default function EditUser() {
    return (
        <ModalLink
            href="/roles/create"
            closeExplicitly={true}
            onClosePrevented={() => toast('Save or cancel the role first.')}
        >
            Add Role
        </ModalLink>
    );
}
```

:::

The `visitModal` function accepts the same listener in its `onClosePrevented` option:

```js
visitModal('/roles/create', {
    config: { closeExplicitly: true },
    onClosePrevented: ({ reason, preventedBy }) => console.log(reason, preventedBy),
})
```

The event receives an object with the `reason`, which is `escape` or `outside`, and `preventedBy`, which is one of the following values:

| Prevented By | Description |
| --- | --- |
| `closeExplicitly` | The modal has the `closeExplicitly` option. It wins over the other two options. |
| `closeOnEscape` | The user pressed the `Esc` key, and the `closeOnEscape` option is `false`. |
| `closeOnClickOutside` | The user clicked outside the modal, and the `closeOnClickOutside` option is `false`. |
| `beforeClose` | A before-close callback returned `false` or called `cancel`. |

Only the `Esc` key and outside clicks emit the event. Your own code knows when its `close` call returns `false`.

### Styling the Pulse

While it pulses, the panel has a `data-close-prevented` attribute with the reason. The theme animates it with a short scale of the panel's `transform`, which adds to the `translate` and `scale` of the [stack styles](/v4/styling#stacked-modals). Users who prefer reduced motion see no pulse.

The attribute stays until the panel's animation finishes, so a style of your own needs an animation as well. For example, to shake the panel instead:

```css
@keyframes shake {
    25% {
        transform: translateX(-0.5rem);
    }

    75% {
        transform: translateX(0.5rem);
    }
}

@media (prefers-reduced-motion: no-preference) {
    .im-modal-content[data-close-prevented] {
        animation: shake 200ms ease-in-out;
    }
}
```
