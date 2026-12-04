# Headless Mode

The package comes with a styled `Modal` component, with a slideover variant, but you may also build your own UI with the `HeadlessModal` component. It gives you the modal's state and methods, and leaves the markup and styling to you. The styled `Modal` component is built on it. Note that we can't provide support for custom UIs, as there are endless ways to build one.

## `HeadlessModal` Component

The `HeadlessModal` component provides the following slot props:

<!-- TODO(adapter): confirm that the Vue slot props match the React render props, including the modal's own props passed along with them. -->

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
| `modalContext` | The modal instance, the same object the [`useModal`](/v4/modal-props#accessing-props-using-usemodal) function returns |
| `onTopOfStack` | Whether the modal is the top modal |
| `reload` | Function to [reload](/v4/reload-props) the modal's props |
| `setOpen` | Function to toggle the modal's open state |
| `shouldRender` | Whether the modal should render its content, which stays `true` until it has left the stack |

The modal's own props are passed along with these, so a page modal may read its props from the same object. Here is an example of the `HeadlessModal` component:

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

You may also call the methods through a ref, as the `closeModal` function in the example does.

## Building Your Own UI

The `HeadlessModal` component keeps the modal in the stack, and the [`useModal`](/v4/modal-props#accessing-props-using-usemodal) function works in everything it renders. It renders no dialog and adds no behavior to the page, though. Your UI renders the dialog and its backdrop, moves focus into it, locks the page's scroll, and closes the modal on the `Esc` key and on outside clicks.

<!-- TODO(adapter): confirm that the Vue HeadlessModal adds no dialog behavior either. -->

Only the top modal should respond to the `Esc` key and outside clicks, which `onTopOfStack` tells you, and only as far as the `closeExplicitly` and `closeOnClickOutside` options of `config` allow. Pass the matching [close reason](/v4/close-modal#close-reasons) to `close`, such as `close('escape')`, so [before-close callbacks](/v4/close-modal#before-close) know why the modal closes.

Once the modal closes, `isOpen` turns `false`, so your UI may play its leave transition. The modal keeps rendering until you call `afterLeave`, once the transition has finished. The modal then leaves the stack, and `shouldRender` turns `false`.
