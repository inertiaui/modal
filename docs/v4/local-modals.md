# Local Modals

Instead of opening a modal from a URL, you may put the modal content directly in the page. This suits a modal that only one page needs, such as a confirmation dialog, and saves a request to the server.

To declare a local modal, add the `Modal` component to your page with a unique `name` prop, and place the content inside it. To open it, set the `href` of a `ModalLink` to the modal's name, prefixed with a `#`:

::: code-group

```vue [Vue]
<template>
    <!-- ... -->

    <ModalLink href="#confirm-action">
        Perform Action
    </ModalLink>

    <Modal name="confirm-action">
        <!-- ... -->
    </Modal>
</template>
```

```jsx [React]
export default function Page() {
    return (
        <div>
            {/* ... */}

            <ModalLink href="#confirm-action">
                Perform Action
            </ModalLink>

            <Modal name="confirm-action">
                {/* ... */}
            </Modal>
        </div>
    );
}
```

:::

The `visitModal` function opens a local modal the same way:

```js
visitModal('#confirm-action')
```

The page must render the `Modal` component before you open it. Opening a name that no rendered `Modal` declares rejects the promise that `visitModal` returns.

Local modals live in the same stack as the modals you open from a URL. They stack on other modals, accept the same [configuration](/v4/configuration) props, run [before-close callbacks](/v4/close-modal#before-close), and may [replace](/v4/nested-stacked-modals#replacing-a-modal) the top modal. The [`useModal`](/v4/modal-props#accessing-props-using-usemodal) function works inside them as well, so a child component may close the local modal it's rendered in. The component that declares the `Modal` sits outside the local modal, though, so `useModal` doesn't return it there. Use the slot props or a ref instead. Local modals have no URL, so the `navigate` option doesn't apply to them.

## Passing Props to Local Modals

You may pass props to a local modal with the `props` option of the `visitModal` function. The modal's slot receives them:

::: code-group

```vue [Vue]
<script setup>
import { Modal, visitModal } from '@inertiaui/modal-vue'

function openConfirmModal() {
    visitModal('#confirm-action', {
        props: {
            message: 'Are you sure you want to delete this item?',
            itemId: 123,
        },
    })
}
</script>

<template>
    <button @click="openConfirmModal">Delete Item</button>

    <Modal name="confirm-action" v-slot="{ message, itemId }">
        <p>{{ message }}</p>
        <button @click="deleteItem(itemId)">Confirm</button>
    </Modal>
</template>
```

```jsx [React]
import { Modal, visitModal } from '@inertiaui/modal-react'

export default function Page() {
    function openConfirmModal() {
        visitModal('#confirm-action', {
            props: {
                message: 'Are you sure you want to delete this item?',
                itemId: 123,
            },
        })
    }

    return (
        <div>
            <button onClick={openConfirmModal}>Delete Item</button>

            <Modal name="confirm-action">
                {({ message, itemId }) => (
                    <div>
                        <p>{message}</p>
                        <button onClick={() => deleteItem(itemId)}>Confirm</button>
                    </div>
                )}
            </Modal>
        </div>
    );
}
```

:::

This is useful for a reusable confirmation modal, or to pass data to a local modal without a request to the server.
