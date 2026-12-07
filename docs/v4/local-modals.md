# Local Modals

Instead of opening a modal from a URL, you may put the modal content directly in the page. This suits a modal that only one page needs, such as a confirmation dialog, and saves a request to the server.

<LiveExample path="/local" :height="360" />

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
    )
}
```

:::

The `visitModal` function opens a local modal the same way:

```js
visitModal('#confirm-action')
```

The page must render the `Modal` component before you open it. Opening a name that no rendered `Modal` declares rejects the promise that `visitModal` returns.

Local modals live in the same stack as the modals you open from a URL. They stack on other modals, accept the same [configuration](/configuration) props, run [before-close callbacks](/close-modal#before-close), and may [replace](/nested-stacked-modals#replacing-a-modal) the top modal. The [`useModal`](/modal-props#accessing-props-using-usemodal) function works inside them as well, so a child component may close the local modal it's rendered in. The component that declares the `Modal` sits outside the local modal, so `useModal` doesn't return it there. Use the slot props or a ref in that component instead. Local modals have no URL, so the `navigate` option doesn't apply to them.

## Passing Props to Local Modals

To pass props to a local modal, you may use the `props` option of the `visitModal` function. The modal's slot receives them:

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
    )
}
```

:::

Props make a local modal reusable, such as one confirmation modal for every item on the page, and pass data to it without a request to the server.

## Keeping a Local Modal Mounted

A local modal renders its content when it opens, and removes it once it closes. Its state goes with it, such as the filters a user typed or a draft they started. To keep that state between opens, you may add the `keep-mounted` prop, or `keepMounted` in React. The content then stays mounted while the modal is closed, and the modal opens again with everything as the user left it:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="#filters">Filters</ModalLink>

    <Modal name="filters" keep-mounted v-slot="{ close }">
        <input v-model="search" type="search" />
        <button type="button" @click="close">Done</button>
    </Modal>
</template>
```

```jsx [React]
export default function Page() {
    return (
        <>
            <ModalLink href="#filters">Filters</ModalLink>

            <Modal name="filters" keepMounted>
                {({ close }) => (
                    <>
                        <input type="search" />
                        <button type="button" onClick={close}>Done</button>
                    </>
                )}
            </Modal>
        </>
    )
}
```

:::

While it's closed, the dialog has the `hidden` attribute, so its content stays out of the tab order and away from screen readers, and the page beneath stays usable. The modal leaves the stack like any other modal, and opens again as the same modal, with the same `id`. Each open gets the `props` and `config` of the new visit, and its own [`closed`](/close-modal#closing-with-a-result) promise. Opening a kept modal that's already open does nothing.

The listeners and before-close callbacks of a visit only last for that visit, while the ones the content registers, such as a [guard](/close-modal#unsaved-changes), stay as long as the content is mounted. The content unmounts with the component that declares the modal, such as when the user leaves the page.

