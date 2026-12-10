# Headless Mode

The package comes with a styled `Modal` component, with a slideover variant, but you may also build your own UI with the `HeadlessModal` component. It gives you the modal's state and methods, and leaves the markup and styling to you. The styled `Modal` component is built on it. We can't provide support for custom UIs, as there are endless ways to build one.

## `HeadlessModal` Component

The `HeadlessModal` component provides the following slot props:

| Prop | Description |
| --- | --- |
| `afterEnter` | Function to call once your enter transition has finished, which emits the `after-enter` event |
| `afterLeave` | Function to call once your leave transition has finished, which removes the modal from the stack |
| `close` | Function to [close](/close-modal) the modal |
| `config` | The [configuration](/configuration) of the modal |
| `descriptionId` | The ID for the element that describes the dialog, as described in [Title and Description](#title-and-description) |
| `emit` | Function to [emit an event](/event-bus) |
| `getChildModal` | Function to get the modal on top of this one |
| `getParentModal` | Function to get the modal beneath this one |
| `id` | The modal's unique ID |
| `index` | The modal's position in the stack |
| `isOpen` | Whether the modal is open |
| `loading` | Whether an [instant modal](/prefetching#instant-modals) is still waiting for its page, as described in [Loading State](#loading-state) |
| `modalContext` | The object the [`useModal`](/modal-props#accessing-props-using-usemodal) function returns |
| `onTopOfStack` | Whether the modal is the top modal |
| `props` | The modal's own props |
| `reload` | Function to [reload](/reload-props) the modal's props |
| `resolve` | Function to close the modal with a [result](/close-modal#closing-with-a-result) for the code that opened it |
| `setOpen` | Function to toggle the modal's open state |
| `shouldRender` | Whether the modal should render its content, which stays `true` until it has left the stack |
| `titleId` | The ID for the element that names the dialog |

Each of the modal's props is also a slot prop of its own, such as `title`, unless it shares its name with one of the slot props above. The `id` slot prop, for example, is always the modal's ID, so read a prop named `id` from `props.id` instead. The following example receives every slot prop:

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
            afterEnter,
            afterLeave,
            close,
            config,
            descriptionId,
            emit,
            getChildModal,
            getParentModal,
            id,
            index,
            isOpen,
            loading,
            modalContext,
            onTopOfStack,
            props,
            reload,
            resolve,
            setOpen,
            shouldRender,
            titleId,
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
                afterEnter,
                afterLeave,
                close,
                config,
                descriptionId,
                emit,
                getChildModal,
                getParentModal,
                id,
                index,
                isOpen,
                loading,
                modalContext,
                onTopOfStack,
                props,
                reload,
                resolve,
                setOpen,
                shouldRender,
                titleId,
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

The `HeadlessModal` component keeps the modal in the stack, and the [`useModal`](/modal-props#accessing-props-using-usemodal) function works in everything it renders. It renders no dialog and adds no behavior to the page, though. Your UI renders the dialog and its backdrop, moves focus into it, locks the page's scroll, and closes the modal on the `Esc` key and on outside clicks.

Only the top modal should respond to the `Esc` key and outside clicks, which `onTopOfStack` tells you, and only as far as the `closeExplicitly`, `closeOnEscape`, and `closeOnClickOutside` options of `config` allow. Pass the matching [close reason](/close-modal#close-reasons) to `close`, such as `close('escape')`, so [before-close callbacks](/close-modal#before-close) know why the modal closes. To let listeners know that your UI kept the modal open, you may emit the `close-prevented` event of [Prevented Closes](/close-modal#prevented-closes), such as `emit('close-prevented', { reason: 'escape', preventedBy: 'closeOnEscape' })`.

The `initialFocus` and `finalFocus` options of `config` hold the [elements to focus](/configuration#initial-focus) once the modal opens and closes, as a selector or an element, or `null`. The `data-inertiaui-modal-open` attribute of the [`<html>` element](/styling#open-modals) needs nothing from your UI, as `HeadlessModal` sets it.

Once your UI has played its enter transition, call `afterEnter`, so listeners of the `after-enter` event know the modal is in place. Without a call to `afterEnter`, the event never fires.

Once the modal closes, `isOpen` turns `false`, so your UI may play its leave transition. The modal keeps rendering until you call `afterLeave`, once the transition has finished. The modal then leaves the stack, and `shouldRender` turns `false`.

### Title and Description

Give your dialog element the role from `config.role`, and point its `aria-labelledby` and `aria-describedby` attributes to the `titleId` and `descriptionId` slot props, so screen readers announce the title and description. The `ModalTitle` and `ModalDescription` components render with these IDs, or you may give them to your own elements:

::: code-group

```vue [Vue]
<script setup>
import { HeadlessModal, ModalDescription, ModalTitle } from '@inertiaui/modal-vue'
</script>

<template>
    <HeadlessModal v-slot="{ config, descriptionId, titleId }">
        <div :role="config.role" aria-modal="true" :aria-labelledby="titleId" :aria-describedby="descriptionId">
            <ModalTitle>Edit User</ModalTitle>
            <ModalDescription>Change the name and email address of the user.</ModalDescription>
        </div>
    </HeadlessModal>
</template>
```

```jsx [React]
import { HeadlessModal, ModalDescription, ModalTitle } from '@inertiaui/modal-react'

export default function EditUser() {
    return (
        <HeadlessModal>
            {({ config, descriptionId, titleId }) => (
                <div role={config.role} aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId}>
                    <ModalTitle>Edit User</ModalTitle>
                    <ModalDescription>Change the name and email address of the user.</ModalDescription>
                </div>
            )}
        </HeadlessModal>
    )
}
```

:::

### Loading State

An [instant modal](/prefetching#instant-modals) opens before its page arrives, and renders the loading component until then. The built-in loading component renders the styled `Modal`, and the [headless entry](#headless-entry) has none, so an instant modal opens there once its page arrives. To show your own UI instead, pass a component whose root is a `HeadlessModal` to the `loading` option of the [configuration](/configuration#loading-panel). Its `loading` slot prop is `true`, so the component may render the same dialog as your other modals with a skeleton inside:

::: code-group

```vue [Vue]
<!-- MyLoadingModal.vue -->
<script setup>
import { HeadlessModal } from '@inertiaui/modal-vue'
import MyDialog from './MyDialog.vue'
</script>

<template>
    <HeadlessModal v-slot="modal">
        <MyDialog :modal="modal">
            <p v-if="modal.loading">Loading...</p>
        </MyDialog>
    </HeadlessModal>
</template>
```

```jsx [React]
// MyLoadingModal.jsx
import { HeadlessModal } from '@inertiaui/modal-react'
import MyDialog from './MyDialog'

export default function MyLoadingModal() {
    return (
        <HeadlessModal>
            {(modal) => <MyDialog modal={modal}>{modal.loading && <p>Loading...</p>}</MyDialog>}
        </HeadlessModal>
    )
}
```

:::

Once the page arrives, the page's own component takes over the same modal, with `loading` set to `false`. The modal keeps its `id`, so a dialog that only plays its entrance once per modal doesn't play it again.

### Confirm and Alert Dialogs

The [`confirm` and `alert`](/confirm-dialogs) functions, the `confirm` prop of `ModalLink`, and guards for unsaved changes open the styled alert dialog, or the browser's own dialog in the [headless entry](#headless-entry). To open your own UI instead, pass a component whose root is a `HeadlessModal` to the `alertDialog` option of the configuration, as described in [Your Own Dialog](/confirm-dialogs#your-own-dialog).

### Kept Local Modals

A [local modal](/local-modals#keeping-a-local-modal-mounted) with the `keep-mounted` prop keeps rendering its slot while it's closed, with `isOpen` and `shouldRender` set to `false`. Your UI then hides its dialog, with the `hidden` attribute or `display: none`, so its content stays out of the tab order and away from screen readers until the modal opens again.

## Headless Entry

An app that renders every modal with its own UI, such as a renderer for another component library built on `HeadlessModal`, doesn't need the styled `Modal` component. To leave it out of your bundle, import from the headless entry of the package instead:

::: code-group

```js [Vue]
import { createInertiaApp } from '@inertiajs/vue3'
import { withModal } from '@inertiaui/modal-vue/headless'

createInertiaApp({
    withApp: withModal,
    // ...
})
```

```js [React]
import { createInertiaApp } from '@inertiajs/react'
import { withModal } from '@inertiaui/modal-react/headless'

createInertiaApp({
    withApp: withModal,
    // ...
})
```

:::

The headless entry exports everything the main entry does, except the `Modal`, `ModalHeader`, `ModalTitle`, `ModalDescription`, and `ModalFooter` components. Your bundle then holds none of their markup, no built-in alert dialog or loading panel, and no tailwind-merge, and your CSS needs no [theme](/installation#tailwind-configuration). Both entries share one modal stack, but an import from the main entry brings the styled components back into your bundle, so import from the headless entry in your components as well. Without `ModalTitle` and `ModalDescription`, give the `titleId` and `descriptionId` slot props to your own elements, as described in [Title and Description](#title-and-description).

The `withModal` function and the `ModalRoot` component of the headless entry render no UI of their own, so a few defaults differ from the main entry:

- The `confirm` and `alert` functions, the `confirm` prop of `ModalLink`, and guards for unsaved changes ask with the browser's own dialog until you set the `alertDialog` option, as described in [Confirm and Alert Dialogs](#confirm-and-alert-dialogs).
- An instant modal opens once its page arrives, like any other modal, until you set the `loading` option, as described in [Loading State](#loading-state).
- In Vue, the `loading` slot of `ModalRoot` is the loading panel itself, so its content needs a `HeadlessModal` at its root.
- The [skeleton](/base-route-url#skeleton) beneath a modal opened by a direct visit is an empty `div` with the `im-skeleton` class and no height. To render your layout instead, set the `skeleton` option.
- The modals share no backdrop, as your UI renders its own.
