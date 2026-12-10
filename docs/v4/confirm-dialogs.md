# Confirm and Alert Dialogs

Inertia Modal ships two functions that ask the user something in a dialog. The `confirm` function returns a promise that resolves to `true` or `false`, and the `alert` function returns a promise that resolves once the user dismisses it. The dialog looks like the AlertDialog of the Laravel starter kits, follows your [theme](/styling), and opens on top of any open modals. Unlike the browser's own `window.confirm`, it doesn't block the page while it waits.

## Confirm

Import the `confirm` function from the package and await it. It resolves to `true` once the user clicks the confirm button, and to `false` once they click the cancel button, press the `Esc` key, or click outside the dialog:

<LiveExample path="/dialogs" :height="360" />

::: code-group

```vue [Vue]
<script setup>
import { router } from '@inertiajs/vue3'
import { confirm } from '@inertiaui/modal-vue'

const props = defineProps({ user: Object })

async function deleteUser() {
    if (await confirm(`Delete ${props.user.name}?`)) {
        router.delete(`/users/${props.user.id}`)
    }
}
</script>

<template>
    <button type="button" @click="deleteUser">Delete</button>
</template>
```

```jsx [React]
import { router } from '@inertiajs/react'
import { confirm } from '@inertiaui/modal-react'

export default function DeleteUser({ user }) {
    async function deleteUser() {
        if (await confirm(`Delete ${user.name}?`)) {
            router.delete(`/users/${user.id}`)
        }
    }

    return (
        <button type="button" onClick={deleteUser}>
            Delete
        </button>
    )
}
```

:::

Inside a file that imports it, the package's `confirm` function takes the place of the browser's global `confirm`. You may call it from anywhere in the browser, such as a store or a composable, once the app is set up with [`withModal`](/installation#inertia-js-configuration).

### Options

A string becomes the title of the dialog. To add a description, change the texts of the buttons, or make the confirm button red for an action that destroys something, pass an object instead:

```js
const confirmed = await confirm({
    title: 'Delete Wade Warren?',
    description: "This permanently deletes the user and their posts. You can't undo this.",
    confirmText: 'Delete',
    cancelText: 'Keep',
    variant: 'destructive',
})
```

| Option | Description |
| --- | --- |
| `title` | The question, which names the dialog for screen readers. |
| `description` | More about what happens, beneath the title. |
| `confirmText` | The text of the confirm button. Defaults to `Confirm`. |
| `cancelText` | The text of the cancel button. Defaults to `Cancel`. |
| `variant` | `default` for the primary button, or `destructive` for a red one. |

## Alert

The `alert` function tells the user something, and resolves once they dismiss the dialog with its button, the `Esc` key, or a click outside. It takes a title, or an object with the same options as `confirm`, except that the text of its only button is the `okText` option, which defaults to `OK`:

::: code-group

```js [Vue]
import { alert } from '@inertiaui/modal-vue'

await alert({
    title: 'Export started',
    description: "We'll email you once the export is ready.",
})
```

```js [React]
import { alert } from '@inertiaui/modal-react'

await alert({
    title: 'Export started',
    description: "We'll email you once the export is ready.",
})
```

:::

## Confirming Before a Modal Opens

To ask before a modal opens, you may pass the `confirm` prop to the `ModalLink` component. It takes a title, or an object with the same options as the `confirm` function. Once the user cancels, the modal stays closed and the link sends no request:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/imports/create" confirm="Start a new import?">
        New Import
    </ModalLink>

    <ModalLink
        href="/imports/create"
        :confirm="{ title: 'Start over?', description: 'This discards the import you started earlier.', confirmText: 'Start over' }"
    >
        Start Over
    </ModalLink>
</template>
```

```jsx [React]
export default function Imports() {
    return (
        <>
            <ModalLink href="/imports/create" confirm="Start a new import?">
                New Import
            </ModalLink>

            <ModalLink
                href="/imports/create"
                confirm={{ title: 'Start over?', description: 'This discards the import you started earlier.', confirmText: 'Start over' }}
            >
                Start Over
            </ModalLink>
        </>
    )
}
```

:::

The prop works for [local modals](/local-modals) as well.

## Unsaved Changes

A [guard](/close-modal#unsaved-changes) for unsaved changes asks with the same dialog, with the message of the guard as its title, or with [your own dialog](#your-own-dialog). After the user goes Back, the address bar already shows the previous page while the dialog asks, and returns to the modal's URL once the user stays. To ask guards with the browser's own dialog instead, or with a function of your own, set the `confirm` option of the [configuration](/configuration#confirming-unsaved-changes):

```js
putConfig('confirm', (message) => window.confirm(message))
```

A reload, or closing the tab, always asks with the browser's own dialog, as browsers allow no other.

## Button Texts

The default texts of the buttons come from the configuration, so you may translate them once, such as in your `app.js` file:

```js
putConfig('confirmText', 'Bevestigen')
putConfig('cancelText', 'Annuleren')
putConfig('okText', 'Oké')
```

The options of a single dialog take precedence over the configuration.

## Look and Behavior

The dialog is a modal with the `alertdialog` [role](/configuration#role), named and described by its title and description, and without a close button. Focus starts on the cancel button of a confirm dialog, the safe choice, and on the only button of an alert.

It always opens as a modal of the `lg` width, never as a slideover, a fullscreen modal, or a sheet. The `Esc` key and outside clicks always close it, whatever the configuration says. It takes the other options from the [configuration](/configuration) of modals, such as the position and the panel classes. The confirm button uses the foreground and surface tokens of the theme, and the destructive button uses the `--color-iui-modal-destructive` token, as listed in [Theme Tokens](/styling#theme-tokens).

To show something else, such as a form or a list, open a component of your own with the `visitModal` function, as described in [Opening a Component](/programmatic-usage#opening-a-component). The `confirm` and `alert` functions open their dialog in the same way, and resolve with the [result](/close-modal#closing-with-a-result) it closes with.

## Your Own Dialog

To ask with a dialog of your own, such as one built with a component library or a [custom UI](/headless-mode), set the `alertDialog` option of the configuration to a component whose root is a `Modal` or `HeadlessModal` component. The `confirm` and `alert` functions, the `confirm` prop of `ModalLink`, and [guards](#unsaved-changes) then open it instead of the built-in dialog:

```js
import MyAlertDialog from './MyAlertDialog.vue'

putConfig('alertDialog', MyAlertDialog)
```

The component receives the following props, with the default button texts of the [configuration](#button-texts) where the call passes none:

| Prop | Description |
| --- | --- |
| `title` | The title of the dialog. |
| `description` | The description beneath the title, or `undefined` without one. |
| `actionText` | The text of the button that confirms, or of the only button of an alert. |
| `cancelText` | The text of the cancel button, or `undefined` for an alert, which has the action button alone. |
| `variant` | `default`, or `destructive` for an action that destroys something. |

The action button closes the modal with the result `true`, through the `resolve` slot prop of `HeadlessModal` or `Modal`. The `confirm` function resolves to `false` once the dialog closes in any other way, such as with its cancel button or the `Esc` key:

::: code-group

```vue [Vue]
<!-- MyAlertDialog.vue -->
<script setup>
import { HeadlessModal } from '@inertiaui/modal-vue'
import MyDialog from './MyDialog.vue'

defineProps({
    title: String,
    description: String,
    actionText: String,
    cancelText: String,
    variant: String,
})
</script>

<template>
    <HeadlessModal v-slot="modal">
        <MyDialog :modal="modal" :title="title" :description="description">
            <button v-if="cancelText !== undefined" type="button" @click="modal.close()">{{ cancelText }}</button>
            <button type="button" :class="{ 'bg-red-600': variant === 'destructive' }" @click="modal.resolve(true)">{{ actionText }}</button>
        </MyDialog>
    </HeadlessModal>
</template>
```

```jsx [React]
// MyAlertDialog.jsx
import { HeadlessModal } from '@inertiaui/modal-react'
import MyDialog from './MyDialog'

export default function MyAlertDialog({ title, description, actionText, cancelText, variant }) {
    return (
        <HeadlessModal>
            {(modal) => (
                <MyDialog modal={modal} title={title} description={description}>
                    {cancelText !== undefined && (
                        <button type="button" onClick={() => modal.close()}>
                            {cancelText}
                        </button>
                    )}
                    <button type="button" className={variant === 'destructive' ? 'bg-red-600' : undefined} onClick={() => modal.resolve(true)}>
                        {actionText}
                    </button>
                </MyDialog>
            )}
        </HeadlessModal>
    )
}
```

:::

A Vue component receives only the props it declares, as with any modal.

The [headless entry](/headless-mode#headless-entry) of the package has no built-in dialog. Until you set the `alertDialog` option, the functions ask with the browser's own `window.confirm` and `window.alert`, with the description beneath the title. The browser's dialogs have buttons of their own, so they ignore the button texts and the variant.

## Testing

In browser tests, the dialog is a modal in the stack like any other, so the [selectors](/testing#browser-testing) of the `PestModalHelpers` class find it. Its confirm button has the `im-alert-dialog-action` class, and its cancel button the `im-alert-dialog-cancel` class:

```php
use InertiaUI\Modal\Testing\PestModalHelpers;

it('keeps the user when the confirmation is cancelled', function () {
    visit('/users')
        ->click('Delete')
        ->assertPresent(PestModalHelpers::waitForModalSelector())
        ->assertSeeIn(PestModalHelpers::modalSelector(), 'Delete Wade Warren?')
        ->click(PestModalHelpers::modalSelector().' .im-alert-dialog-cancel')
        ->assertNotPresent(PestModalHelpers::modalSelector())
        ->assertSee('Wade Warren');
});
```

A dialog that a guard opens above a modal has the next position in the stack, such as `PestModalHelpers::modalSelector(1)` above the first modal.
