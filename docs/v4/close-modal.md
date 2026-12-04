# Close Modal

Modals and slideovers close in several ways: through the close button, the `Esc` key, a click outside the modal, the browser's Back button, your own code, or an instruction from the server. This page covers each of them, and how to keep a modal open with a before-close callback.

## Closing From the Client

Both the modal and the slideover have a close button by default. You may hide it with the `close-button` prop, as documented in [Configuration](/v4/configuration#close-button). To close the modal from your own button, use the `close` slot prop of the `Modal` component:

<!-- TODO(adapter): confirm the close slot prop and the React render prop. -->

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

<!-- TODO(adapter): confirm the methods the Modal component exposes through a ref. -->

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

A form in a modal usually submits with Inertia's [form helper](https://inertiajs.com/docs/v3/the-basics/forms) and redirects back. A redirect back to the page beneath the modals keeps them open, so validation errors show in the modal. To close the modal once the form succeeds, chain the `closeModal` method to the redirect:

```php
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

The `closeModal` method closes the top modal, so a parent modal beneath it stays open. To close every modal, pass `all: true`:

```php
return back()->closeModal(all: true);
```

The redirect keeps working like any other redirect, so you may chain methods such as `with` to flash a message to the page.

### Closing From Other Code

To close modals from code that doesn't build the redirect, such as an action class, you may call the `Inertia::closeModal` method. It accepts the same `all` argument:

```php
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

Both methods send the instruction as [Inertia flash data](https://inertiajs.com/docs/v3/data-props/flash-data), so it reaches the browser with the next Inertia page response, such as the page a redirect leads to.

## Before Close

To keep a modal open, such as when a form has unsaved changes, you may pass a `beforeClose` callback. It receives an event with the `reason` the modal is closing, a `cancelable` flag, and a `cancel` function. Returning `false` or calling `cancel` keeps the modal open:

<!-- TODO(adapter): confirm the before-close prop name on ModalLink and Modal, and whether Vue uses a prop or an event. -->

::: code-group

```vue [Vue]
<script setup>
import { Modal } from '@inertiaui/modal-vue'
import { useForm } from '@inertiajs/vue3'

const form = useForm({ name: '' })

function beforeClose({ cancelable, cancel }) {
    if (cancelable && form.isDirty && !confirm('Discard your changes?')) {
        cancel()
    }
}
</script>

<template>
    <Modal :before-close="beforeClose">
        <!-- ... -->
    </Modal>
</template>
```

```jsx [React]
import { Modal } from '@inertiaui/modal-react'
import { useForm } from '@inertiajs/react'

export default function CreateRole() {
    const form = useForm({ name: '' })

    function beforeClose({ cancelable, cancel }) {
        if (cancelable && form.isDirty && !confirm('Discard your changes?')) {
            cancel()
        }
    }

    return (
        <Modal beforeClose={beforeClose}>
            {/* ... */}
        </Modal>
    );
}
```

:::

The callback may also return a promise, such as one from your own confirmation dialog. The modal then waits for the promise before it closes, and stays open once it resolves to `false`.

The `visitModal` function accepts the same callback in its `beforeClose` option:

```js
visitModal('/roles/create', {
    beforeClose: ({ reason }) => reason !== 'outside',
})
```

A child component may register a callback with the `onBeforeClose` method of the `useModal` function. The method returns a function that removes the callback again:

::: code-group

```js [Vue]
import { useModal } from '@inertiaui/modal-vue'

const modal = useModal()

const removeCallback = modal.onBeforeClose(({ cancel }) => {
    // ...
})
```

```js [React]
import { useModal } from '@inertiaui/modal-react'

const modal = useModal()

const removeCallback = modal.onBeforeClose(({ cancel }) => {
    // ...
})
```

:::

<!-- TODO(adapter): confirm onBeforeClose on useModal(), and whether React needs it inside a useEffect. -->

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
