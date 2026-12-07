# Modal Layout

The `Modal` component renders your page in a panel. This page covers how to keep a header and footer in view while the body scrolls, and how to show popovers, dropdowns, and other elements that render outside the panel.

## Header and Footer

By default, the screen around a modal scrolls, so a long form pushes its buttons out of view. To keep the header and the buttons in view, set the [`scroll`](/configuration#scroll) prop to `inside` and pass the content of the header and footer separately. The modal then stays within the screen, and only the body between the header and footer scrolls. In Vue, use the `header` and `footer` slots. In React, use the `header` and `footer` props:

<LiveExample path="/profile" />

::: code-group

```vue [Vue]
<script setup>
import { Modal, ModalDescription, ModalTitle } from '@inertiaui/modal-vue'
</script>

<template>
    <Modal scroll="inside">
        <template #header>
            <ModalTitle>Edit Profile</ModalTitle>
            <ModalDescription>Change your contact details.</ModalDescription>
        </template>

        <form id="profile-form" @submit.prevent="submit">
            <!-- Many form fields -->
        </form>

        <template #footer="{ close }">
            <button type="button" @click="close">Cancel</button>
            <button type="submit" form="profile-form">Save</button>
        </template>
    </Modal>
</template>
```

```jsx [React]
import { Modal, ModalDescription, ModalTitle } from '@inertiaui/modal-react'

export default function EditProfileModal() {
    return (
        <Modal
            scroll="inside"
            header={
                <>
                    <ModalTitle>Edit Profile</ModalTitle>
                    <ModalDescription>Change your contact details.</ModalDescription>
                </>
            }
            footer={({ close }) => (
                <>
                    <button type="button" onClick={close}>Cancel</button>
                    <button type="submit" form="profile-form">Save</button>
                </>
            )}
        >
            <form id="profile-form" onSubmit={submit}>
                {/* Many form fields */}
            </form>
        </Modal>
    )
}
```

:::

The footer sits outside the form, so the example gives the form an `id` and points the submit button to it with the `form` attribute.

The `header` and `footer` slots receive the same props as the default slot. In React, the `header` and `footer` props accept an element or a function that receives the render props. The header looks like the DialogHeader of the starter kits and the footer like the DialogFooter, or like the SheetHeader and SheetFooter in a slideover. The `title` and `description` props render in the same header, above the `header` slot.

Slideovers scroll inside by default, so their header and footer stay in view without the `scroll` prop. You may also use the header and footer with `scroll` set to `outside`, such as for their look alone. The `ModalHeader` and `ModalFooter` components render the same look anywhere in the default slot, but they scroll along with the body.

## Popovers and Dropdowns

A blocking modal uses the native `<dialog>` element, which the browser shows above the rest of the page. A popover, dropdown, or select that renders its content into `body`, as the shadcn/ui components of the Laravel starter kits do, then ends up behind the modal. To show it above the modal, render it into the modal's portal container instead. The `portalContainer` property of the [`useModal`](/modal-props#accessing-props-using-usemodal) function holds that element:

::: code-group

```vue [Vue]
<script setup>
import { useModal } from '@inertiaui/modal-vue'
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui'

const modal = useModal()
</script>

<template>
    <PopoverRoot>
        <PopoverTrigger>Choose a role</PopoverTrigger>
        <PopoverPortal :to="modal?.portalContainer.value ?? 'body'">
            <PopoverContent>
                <!-- ... -->
            </PopoverContent>
        </PopoverPortal>
    </PopoverRoot>
</template>
```

```jsx [React]
import { useModal } from '@inertiaui/modal-react'
import * as Popover from '@radix-ui/react-popover'

export default function RoleSelect() {
    const modal = useModal()

    return (
        <Popover.Root>
            <Popover.Trigger>Choose a role</Popover.Trigger>
            <Popover.Portal container={modal?.portalContainer}>
                <Popover.Content>{/* ... */}</Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    )
}
```

:::

In Vue, `portalContainer` is a computed ref, so the template reads its `value`. Outside a modal, `useModal` returns `null`, so the popover renders into `body` as usual. Clicks inside the portal container don't count as clicks outside the modal.

The shadcn/ui components of the starter kits render their portal themselves, so read the container in the component that renders it. For a select, that is `SelectContent`, in `resources/js/components/ui/select/SelectContent.vue` of the Vue starter kit and `resources/js/components/ui/select.tsx` of the React starter kit:

::: code-group

```vue [Vue]
<script setup lang="ts">
import { useModal } from '@inertiaui/modal-vue' // [!code ++]

// ...

const modal = useModal() // [!code ++]
</script>

<template>
    <SelectPortal> <!-- [!code --] -->
    <SelectPortal :to="modal?.portalContainer.value ?? 'body'"> <!-- [!code ++] -->
        <!-- ... -->
    </SelectPortal>
</template>
```

```tsx [React]
import { useModal } from '@inertiaui/modal-react' // [!code ++]

function SelectContent({ className, children, position = 'popper', ...props }) {
    const modal = useModal() // [!code ++]

    return (
        <SelectPrimitive.Portal> // [!code --]
        <SelectPrimitive.Portal container={modal?.portalContainer}> // [!code ++]
            {/* ... */}
        </SelectPrimitive.Portal>
    )
}
```

:::

Make the same change to `DropdownMenuContent` and `TooltipContent`, and to any popover you add.

## Elements Outside the Panel

Some components render outside the modal's panel on their own, such as the toasts of a notification library or the calendar of a date picker. A click on them would then count as a click outside the modal and close it. To prevent this, add the `data-inertiaui-portal` attribute to the element they render into, or to the element itself. Clicks inside any element with this attribute don't count as clicks outside the modal:

```html
<div data-inertiaui-portal>
    <!-- The toasts of your notification library -->
</div>
```
