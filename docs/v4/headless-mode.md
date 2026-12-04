# Headless Mode

The package comes with a styled `Modal` component, with a slideover variant, but you may also build your own UI with the `HeadlessModal` component. It gives you the modal's state and methods, and leaves the markup and styling to you. The styled `Modal` component is built on it. Note that we can't provide support for custom UIs, as there are endless ways to build one.

## `HeadlessModal` Component

The `HeadlessModal` component provides the following slot props:

<!-- TODO(adapter): confirm the slot props, and list new ones such as props, onBeforeClose, poll, or a portal container for popovers. -->

| Prop | Description |
| --- | --- |
| `afterLeave` | Function to call once your leave transition has finished, which removes the modal from the stack |
| `close` | Function to [close](/v4/close-modal) the modal |
| `config` | The [configuration](/v4/configuration) of the modal |
| `emit` | Function to [emit an event](/v4/event-bus) |
| `getChildModal` | Function to get the modal on top of this one |
| `getParentModal` | Function to get the modal beneath this one |
| `id` | The modal's unique ID |
| `index` | The modal's position in the stack |
| `isOpen` | Whether the modal is open |
| `modalContext` | Object with all of the props in this table |
| `onTopOfStack` | Whether the modal is the top modal |
| `reload` | Function to [reload](/v4/reload-props) the modal's props |
| `setOpen` | Function to toggle the modal's open state |
| `shouldRender` | Whether the modal should render its content, which stays `true` until it has left the stack |

Once the modal closes, `isOpen` turns `false`, so your UI may play its leave transition. Call `afterLeave` once the transition has finished, so the modal leaves the stack and `shouldRender` turns `false`. Only the top modal should respond to the `Esc` key and outside clicks, which `onTopOfStack` tells you.

<!-- TODO(adapter): describe what HeadlessModal still handles itself, such as focus, the Esc key, scroll locking, and the portal, and what a custom UI must do. -->

Here is an example of the `HeadlessModal` component:

::: code-group

```vue [Vue]
<script setup>
import { HeadlessModal } from '@inertiaui/modal-vue'
import { ref } from 'vue'

const modal = ref(null)

function closeModal() {
    modal.value.close()
}
</script>

<template>
    <HeadlessModal
        ref="modal"
        v-slot="{
            afterLeave,
            close,
            config,
            emit,
            getChildModal,
            getParentModal,
            id,
            index,
            isOpen,
            modalContext,
            onTopOfStack,
            reload,
            setOpen,
            shouldRender,
        }"
    >
        <!-- Your custom modal here -->
    </HeadlessModal>
</template>
```

```jsx [React]
import { HeadlessModal } from '@inertiaui/modal-react'
import { useRef } from 'react'

export default function EditUser() {
    const modalRef = useRef(null)

    function closeModal() {
        modalRef.current.close()
    }

    return (
        <HeadlessModal ref={modalRef}>
            {({
                afterLeave,
                close,
                config,
                emit,
                getChildModal,
                getParentModal,
                id,
                index,
                isOpen,
                modalContext,
                onTopOfStack,
                reload,
                setOpen,
                shouldRender,
            }) => (
                <div>{/* Your custom modal here */}</div>
            )}
        </HeadlessModal>
    )
}
```

:::
