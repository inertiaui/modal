# Configuration

The `ModalLink` and `Modal` components accept several props that customize the behavior and style of a modal. You may also change the defaults for every modal in your app, or build the options on the server.

## Available Props

You may use the following props on both the `ModalLink` and `Modal` components. The props you pass to `ModalLink` take precedence over the ones you pass to `Modal`, which take precedence over the [default configuration](#default-configuration). The `visitModal` function takes the same props in its `config` option, as described in [Programmatic Usage](/programmatic-usage#options).

### `blocking`

A modal blocks the page beneath it by default, so the page doesn't respond to clicks or the keyboard until the modal closes. To leave the page interactive, you may set `blocking` to `false`. Inertia Modal then opens the native dialog with `show` instead of `showModal`, so the user may keep working with the page while the dialog stays open:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/notes/create" :blocking="false">
        New Note
    </ModalLink>
</template>
```

```jsx [React]
export default function NotesIndex() {
    return (
        <ModalLink href="/notes/create" blocking={false}>
            New Note
        </ModalLink>
    )
}
```

:::

A non-blocking modal has no backdrop, and leaves the page scrollable. Focus may move between the modal and the page, the `Esc` key closes the modal only while focus is inside it, and clicks outside it never close it. This works the same with `useNativeDialog` set to `false`.

### `close-button`

The `close-button` prop shows or hides the close button of the modal. The close button is shown by default:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" :close-button="false">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" closeButton={false}>
            Create User
        </ModalLink>
    )
}
```

:::

To render your own close button, see [Close Modal](/close-modal). To translate the text screen readers announce for the close button, see [Close Button Label](#close-button-label).

### `close-explicitly`

By default, a modal closes when the user clicks outside of it, presses the `Esc` key, or [swipes](#swipe-to-close) a slideover or sheet away. To turn all three off, you may set `close-explicitly` to `true`. The user then closes the modal with the close button or with your own code:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" :close-explicitly="true">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" closeExplicitly={true}>
            Create User
        </ModalLink>
    )
}
```

:::

### `close-on-click-outside`

The `close-on-click-outside` prop controls whether clicking outside the modal closes it, and is `true` by default. A click only counts as outside when both the press and the release of the pointer land outside the modal, so selecting text in a field and releasing the mouse over the backdrop keeps the modal open.

To keep the modal open on outside clicks while `Esc` still closes it, you may set the prop to `false`:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" :close-on-click-outside="false">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" closeOnClickOutside={false}>
            Create User
        </ModalLink>
    )
}
```

:::

### `close-on-escape`

The `close-on-escape` prop controls whether the `Esc` key closes the modal, and is `true` by default. To keep the modal open on `Esc` while outside clicks still close it, you may set the prop to `false`:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" :close-on-escape="false">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" closeOnEscape={false}>
            Create User
        </ModalLink>
    )
}
```

:::

> [!TIP] closeExplicitly, closeOnClickOutside, and closeOnEscape
> Use `closeExplicitly` to turn off outside clicks, the `Esc` key, **and** swipes, whatever the other two props say. Use `closeOnClickOutside` or `closeOnEscape` to turn off one of them while the other still closes the modal. Once one of them keeps the modal open, the panel pulses and the modal emits a `close-prevented` event, as described in [Prevented Closes](/close-modal#prevented-closes).

### `final-focus`

Once a modal closes, focus returns to the element that had it before the modal opened, usually the link or button that opened it. Sometimes that element is gone, such as the delete button of a row you just deleted, or there never was one, such as on a direct visit to the modal's URL. The `final-focus` prop sets the element to focus instead, as a CSS selector or an element:

::: code-group

```vue [Vue]
<template>
    <ModalLink :href="`/users/${user.id}/delete`" final-focus="#users-heading">
        Delete
    </ModalLink>
</template>
```

```jsx [React]
export default function UserRow({ user }) {
    return (
        <ModalLink href={`/users/${user.id}/delete`} finalFocus="#users-heading">
            Delete
        </ModalLink>
    )
}
```

:::

Inertia Modal looks up the selector on the whole page once the modal has closed. A selector that matches nothing leaves focus where the browser put it. An element that isn't focusable by itself, such as a heading, needs a `tabindex="-1"` attribute. A modal that doesn't [block](#blocking) the page leaves focus alone when the user already moved it to the page.

### `fullscreen`

The `fullscreen` prop makes the modal fill the screen, without the margin around it and without its radius, border, and shadow. It's `false` by default. A fullscreen modal works well with [inside scroll](#scroll), so its [header and footer](/modal-layout#header-and-footer) stay at the top and bottom of the screen while its body scrolls:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/posts/create" fullscreen scroll="inside">
        New Post
    </ModalLink>
</template>
```

```jsx [React]
export default function PostIndex() {
    return (
        <ModalLink href="/posts/create" fullscreen scroll="inside">
            New Post
        </ModalLink>
    )
}
```

:::

A slideover may fill the screen as well. It then slides in from its side over the whole screen.

### `fullscreen-below`

The `fullscreen-below` prop makes the modal fill the screen on screens narrower than a breakpoint, like the [`fullscreen`](#fullscreen) prop does, and keeps it a dialog on wider screens. Valid values are Tailwind's breakpoints: `sm`, `md`, `lg`, `xl`, and `2xl`. It's `false` by default:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" fullscreen-below="md">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" fullscreenBelow="md">
            Create User
        </ModalLink>
    )
}
```

:::

The switch happens in CSS, with Tailwind's `max-*` variants, so the modal changes as soon as the screen crosses the breakpoint, such as when a phone turns sideways. To let every modal fill the screen on phones, you may set it in the [default configuration](#default-configuration):

```js
putConfig('modal.fullscreenBelow', 'sm')
```

A modal may then pass `false` to stay a dialog at every width.

### `initial-focus`

Once a modal opens, Inertia Modal focuses the first element in it with the `autofocus` attribute, or else its first control. The `initial-focus` prop sets the element to focus instead, as a CSS selector of an element in the modal, or an element in it:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/1/edit" initial-focus="#email">
        Change Email
    </ModalLink>
</template>
```

```jsx [React]
export default function UserShow() {
    return (
        <ModalLink href="/users/1/edit" initialFocus="#email">
            Change Email
        </ModalLink>
    )
}
```

:::

The content of a modal renders once the modal opens, so a selector is the way to point to an element in it. A selector that matches nothing leaves focus to the `autofocus` element or the first control, as usual.

### `max-width`

The `max-width` prop sets the maximum width of the modal. The default is `lg` for modals and `sm` for slideovers. Valid values are `sm`, `md`, `lg`, `xl`, `2xl`, `3xl`, `4xl`, `5xl`, `6xl`, `7xl`, and `full`:

<LiveExample path="/sizes" :height="380" />

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" max-width="2xl">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" maxWidth="2xl">
            Create User
        </ModalLink>
    )
}
```

:::

Each value reads its width from a `--container-iui-modal-*` token, which follows Tailwind's container scale. To change what a value means, such as making every `xl` modal wider, redefine its token as described in [Styling](/styling#widths).

With `full`, a modal spans the width of the screen, minus the margin around it, and a slideover keeps three quarters of the width, like the Sheet of the starter kits. To fill the whole screen instead, see [`fullscreen`](#fullscreen). A slideover at the `top` or `bottom` always spans the width of the screen, so it ignores `max-width`.

### `part-classes`

<a id="padding-classes"></a>
<a id="panel-classes"></a>

The `part-classes` prop sets the classes of the parts of the modal, such as its panel, title, or footer. Each part's classes replace the default classes they conflict with, and the other defaults stay:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" :part-classes="{ panel: 'p-8' }">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" partClasses={{ panel: 'p-8' }}>
            Create User
        </ModalLink>
    )
}
```

:::

See [Part Classes](/styling#part-classes) for the available parts and how the classes merge.

### `portal`

The `portal` prop sets the element the modal renders into, as a CSS selector or an element. Modals render into `body` by default, and so does a selector that matches no element:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" portal="#modals">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" portal="#modals">
            Create User
        </ModalLink>
    )
}
```

:::

To change the element for every modal, see [Default Portal](#default-portal). To render popovers and dropdowns above a modal, see [Popovers and Dropdowns](/modal-layout#popovers-and-dropdowns).

### `position`

The `position` prop sets the position of the modal. The default is `center` for modals and `right` for slideovers. Valid values for modals are `bottom`, `center`, and `top`. Valid values for slideovers are `left`, `right`, `top`, and `bottom`:

<LiveExample path="/positions" :height="360" />

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" position="top">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" position="top">
            Create User
        </ModalLink>
    )
}
```

:::

A slideover at the `top` or `bottom` slides in from that edge and spans the width of the screen, like the Sheet of the starter kits on those sides. Its content sets its height, up to 80% of the screen, after which its body [scrolls inside](#scroll). The `--iui-modal-slideover-max-height` token sets that limit, as described in [Styling](/styling#slideover-height):

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/products/filters" slideover position="bottom">
        Filters
    </ModalLink>
</template>
```

```jsx [React]
export default function ProductIndex() {
    return (
        <ModalLink href="/products/filters" slideover position="bottom">
            Filters
        </ModalLink>
    )
}
```

:::

### `reload-on-close`

The `reload-on-close` prop reloads the page beneath the modal once the user closes the modal, so the page shows what the user changed in it. A modal on top of another modal reloads that modal instead, with its [`reload`](/reload-props) method. It's `false` by default:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/invoices/1/edit" reload-on-close>
        Edit Invoice
    </ModalLink>
</template>
```

```jsx [React]
export default function InvoicesIndex() {
    return (
        <ModalLink href="/invoices/1/edit" reloadOnClose>
            Edit Invoice
        </ModalLink>
    )
}
```

:::

To reload some props only, you may pass an object with `only` or `except`, like a [partial reload](https://inertiajs.com/docs/v3/data-props/partial-reloads):

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/invoices/1/edit" :reload-on-close="{ only: ['invoices', 'total'] }">
        Edit Invoice
    </ModalLink>
</template>
```

```jsx [React]
export default function InvoicesIndex() {
    return (
        <ModalLink href="/invoices/1/edit" reloadOnClose={{ only: ['invoices', 'total'] }}>
            Edit Invoice
        </ModalLink>
    )
}
```

:::

The prop reloads for the [close reasons](/close-modal#close-reasons) of the user and your own code: `escape`, `outside`, `close-button`, `swipe`, `back`, and `programmatic`. A modal that closes for the `navigation`, `server`, `replace`, or `error` reason doesn't reload what's beneath it, as the page beneath either changes or already got fresh props from the server. Modals that close together, such as a modal and the modals stacked on it, reload what stays beneath them once.

To reload every open URL-backed modal and the base page, you may pass `all`:

::: code-group

```vue [Vue]
<ModalLink href="/appointments/1/edit" reload-on-close="all">
    Edit Appointment
</ModalLink>
```

```jsx [React]
<ModalLink href="/appointments/1/edit" reloadOnClose="all">
    Edit Appointment
</ModalLink>
```

:::

To combine a stack-wide refresh with partial props or [automatic closing on selected error statuses](/reload-props#closing-unavailable-modals), use an object with `all: true`:

```js
visitModal('/appointments/1/edit', {
    config: {
        reloadOnClose: { all: true, only: ['appointments'], closeOnError: [404] },
    },
})
```

Each surviving modal and the base page reloads at most once for modals that close together. Local and component modals stay as they are.

### `role`

The `role` prop sets the role of the dialog element, which tells screen readers what kind of dialog it is. The default is `dialog`. For an urgent message that needs a response, such as a confirmation before deleting something, you may set it to `alertdialog`:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/1/delete" role="alertdialog">
        Delete User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/1/delete" role="alertdialog">
            Delete User
        </ModalLink>
    )
}
```

:::

The native `<dialog>` element has the `dialog` role of its own, so it only gets a `role` attribute for `alertdialog`. An alert dialog should have a title and a description, as described in [Title and Description](/basic-usage#title-and-description). On `ModalLink`, any other `role`, such as `menuitem`, stays on the link element itself.

### `scroll`

The `scroll` prop sets what scrolls once a modal is taller than the screen. With `outside`, the screen around the modal scrolls, along with the whole modal. With `inside`, the modal stays within the screen and only its body scrolls, so its [header and footer](/modal-layout#header-and-footer) stay in view. Modals default to `outside`, and slideovers to `inside`:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" scroll="inside">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" scroll="inside">
            Create User
        </ModalLink>
    )
}
```

:::

### `sheet-below`

The `sheet-below` prop shows the modal as a bottom sheet on screens narrower than a breakpoint: across the width of the screen, anchored to its bottom, with rounded top corners. The sheet slides up from the bottom, and the user may [swipe it down](#swipe-to-close) to close it. A grab handle at its top shows that the sheet swipes, unless `swipe-to-close` is off. On wider screens, it stays a modal. Valid values are Tailwind's breakpoints: `sm`, `md`, `lg`, `xl`, and `2xl`. It's `false` by default:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/posts/1/share" sheet-below="sm">
        Share
    </ModalLink>
</template>
```

```jsx [React]
export default function PostShow() {
    return (
        <ModalLink href="/posts/1/share" sheetBelow="sm">
            Share
        </ModalLink>
    )
}
```

:::

On a phone, a short drag springs the sheet back, and a flick closes it:

<DemoMedia name="sheet-swipe" alt="A Share sheet on a phone that springs back after a short drag and closes after a flick down" />

A sheet is as tall as its content, up to 85% of the screen, which the `--iui-modal-sheet-max-height` [variable](/styling#sheet-height) sets. Beyond that, its body scrolls between its [header and footer](/modal-layout#header-and-footer), whatever its [`scroll`](#scroll) prop. A sheet without a header or footer scrolls as a whole. A slideover may show as a sheet as well, and a sheet opened on top of another moves the one beneath up, like a [stacked](#stack) slideover at the bottom.

The switch follows a media query, so an open modal turns into a sheet and back as the screen crosses the breakpoint, such as when a phone turns sideways. Filling the screen wins over the sheet. A [`fullscreen`](#fullscreen) modal never shows as a sheet, and a modal with [`fullscreen-below`](#fullscreen-below) fills the screen below that breakpoint and shows as a sheet from there up to its `sheet-below` breakpoint.

To show every modal as a sheet on phones, set it in the [default configuration](#default-configuration):

```js
putConfig('modal.sheetBelow', 'sm')
```

The [confirm and alert dialogs](/confirm-dialogs) still stay in the middle of the screen at every width.

### `slideover`

The `slideover` prop opens the page as a slideover instead of a modal. It's `false` by default:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" slideover>
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" slideover>
            Create User
        </ModalLink>
    )
}
```

:::

### `stack`

The `stack` prop sets how a modal looks while another modal is open on top of it. The default is `cascade`: the modal shrinks a little and moves up, so its top edge shows above the modal in front, even when that modal is as large as it is. A slideover moves away from its edge instead, so one at the `bottom` moves up and one at the `top` moves down, and a modal at the `top` position moves down. Each level deeper shrinks it a little further, and modals three or more levels deep fade out.

The other styles are `dim`, `hide`, and `blur`. The `dim` style darkens the modal beneath and moves it like `cascade` does, without shrinking it, so its edge still shows past the modal in front. The `hide` style hides the modal beneath until the modal on top closes, and `blur` blurs it, like Inertia Modal 3.x did:

<LiveExample path="/stack" />

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" stack="dim">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" stack="dim">
            Create User
        </ModalLink>
    )
}
```

:::

The style belongs to the modal beneath, so a `dim` modal stays dimmed under any modal you open on top of it. To change the style of every modal, set the `stack` option of the [default configuration](#default-configuration):

```js
putConfig('stack', 'hide')
```

You may also pass a name of your own and style it in your CSS. See [Stacked Modals](/styling#stacked-modals) for the attributes and variables to style it with, and for changing the distances of the built-in styles.

### `swipe-to-close`

On touch screens, the user may swipe a slideover toward its edge, or a [bottom sheet](#sheet-below) down, to close it. The panel follows the finger, and the backdrop fades along. Letting go past 30% of the way, or with a quick flick, closes the modal, and otherwise, the panel springs back. The `swipe-to-close` prop turns this off. It's `true` by default:

::: code-group

```vue [Vue]
<template>
    <ModalLink href="/users/create" slideover :swipe-to-close="false">
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink href="/users/create" slideover swipeToClose={false}>
            Create User
        </ModalLink>
    )
}
```

:::

The recording below shows a slideover that closes with a swipe on a phone:

<DemoMedia name="slideover-swipe" alt="A Comments slideover on a phone that the user drags toward the right edge and lets go, which closes it" />

A swipe works with touch and a pen, but not with a mouse, so dragging with a mouse keeps selecting text, like it does on the rest of the page. A swipe doesn't start on a field, such as an input, textarea, or select, or on a slider, a video or audio element, a draggable element, or editable content. It doesn't start while text in the panel is selected either. While the content under the finger can still scroll toward the edge, the finger scrolls it, and the swipe takes over once the content reaches its end. To keep a swipe from starting on an element of your own, such as a carousel, give it the `data-inertiaui-no-swipe` attribute.

A swipe closes the modal with the `swipe` [close reason](/close-modal#close-reasons), so [`close-explicitly`](#close-explicitly) and a [before-close callback](/close-modal#before-close) may keep it open. The panel then springs back, and the modal emits [`close-prevented`](/close-modal#prevented-closes). The `close-on-escape` and `close-on-click-outside` props don't apply to a swipe. Only the modal on top of the stack swipes, and as it moves away, the modal beneath moves back toward where it was before.

A centered modal doesn't swipe, unless it shows as a sheet.

## Visit Options

The `ModalLink` component and the `visitModal` function accept a few more options, which apply to the visit that opens the modal rather than to the modal itself:

- `navigate` shows the modal URL in the address bar and gives the modal a history entry. See [Base Route / URL](/base-route-url).
- `replace` closes the modal on top of the stack and opens the new modal in its place. See [Replacing a Modal](/nested-stacked-modals#replacing-a-modal).
- `instant` opens the modal at once with a loading panel, and shows the page once the server responds. See [Instant Modals](/prefetching#instant-modals).
- `progress` sets the delay of the progress bar, or hides it. See [Progress Bar](/prefetching#progress-bar).
- `before-close`, or `beforeClose` in React and `visitModal`, may keep the modal open. See [Before Close](/close-modal#before-close).

## Default Configuration

To set the defaults for every modal and slideover, import the `putConfig` function, such as in your `app.js` file:

::: code-group

```js [Vue]
import { putConfig } from '@inertiaui/modal-vue'
```

```js [React]
import { putConfig } from '@inertiaui/modal-react'
```

:::

You may call `putConfig` with an object of the defaults you want to set. The following example sets every option to its default value. Modals and slideovers have separate keys:

```js
putConfig({
    type: 'modal',
    navigate: false,
    useNativeDialog: true,
    progress: { delay: 250 },
    portal: 'body',
    skeleton: null,
    loading: null,
    alertDialog: null,
    confirm: (message) => confirm(message), // the confirm function of the package
    stack: 'cascade',
    role: 'dialog',
    reloadOnClose: false,
    closeLabel: 'Close',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    okText: 'OK',
    modal: {
        closeButton: true,
        closeExplicitly: false,
        closeOnClickOutside: true,
        closeOnEscape: true,
        maxWidth: 'lg',
        partClasses: {},
        position: 'center',
        scroll: 'outside',
        fullscreen: false,
        fullscreenBelow: false,
        sheetBelow: false,
        swipeToClose: true,
    },
    slideover: {
        closeButton: true,
        closeExplicitly: false,
        closeOnClickOutside: true,
        closeOnEscape: true,
        maxWidth: 'sm',
        partClasses: {},
        position: 'right',
        scroll: 'inside',
        fullscreen: false,
        fullscreenBelow: false,
        sheetBelow: false,
        swipeToClose: true,
    },
})
```

The `type` option opens every modal as a slideover once you set it to `slideover`. The `stack` option sets the [stack style](#stack) of every modal, and the `role` option sets the [role](#role) of every dialog. The `reloadOnClose` option makes every modal [reload what's beneath it](#reload-on-close) once the user closes it. The `confirmText`, `cancelText`, and `okText` options hold the default texts of the buttons of the `confirm` and `alert` functions, as described in [Button Texts](/confirm-dialogs#button-texts).

The other options have their own sections: `closeLabel` in [Close Button Label](#close-button-label), `loading` in [Loading Panel](#loading-panel), and `confirm` in [Confirming Unsaved Changes](#confirming-unsaved-changes). The `alertDialog` option sets the component of the `confirm` and `alert` functions, as described in [Your Own Dialog](/confirm-dialogs#your-own-dialog). The `navigate` option is covered in [Base Route / URL](/base-route-url#configure-globally), and the `skeleton` option in [Skeleton](/base-route-url#skeleton).

You don't need to pass the whole object. The keys you leave out get their default values, even when an earlier `putConfig` call set them:

```js
putConfig({
    modal: {
        closeButton: false,
    },
})
```

Alternatively, you may pass a key in dot notation and a value to the `putConfig` function, which leaves the other options as they are:

```js
putConfig('modal.closeButton', false)
```

### Native Dialog

Modals use the native HTML `<dialog>` element by default, which brings native focus handling and makes the rest of the page inert. To render a `<div>` based dialog instead, set `useNativeDialog` to `false`. Inertia Modal then marks the elements outside the dialog as inert itself:

```js
putConfig('useNativeDialog', false)
```

### Progress Bar

Inertia's progress bar shows once a modal request takes longer than 250 milliseconds. You may change the delay for every modal with the `progress` option:

```js
putConfig('progress', { delay: 500 })
```

To hide the progress bar for modal requests, set the option to `false`:

```js
putConfig('progress', false)
```

When you disable Inertia's progress bar by passing `progress: false` to `createInertiaApp`, modal requests don't show it either.

### Default Portal

Modals render into `body` by default. To render every modal into another element, set the `portal` option to a CSS selector or an element:

```js
putConfig('portal', '#modals')
```

### Close Button Label

The close button shows an icon, with the text `Close` for screen readers. To translate the text, set the `closeLabel` option:

```js
putConfig('closeLabel', 'Sluiten')
```

### Loading Panel

An [instant modal](/prefetching#instant-modals) shows a loading panel until its page arrives: the styled modal, with the props of the `ModalLink` or the `config` option of `visitModal`, around a few pulsing lines. To show something else, set the `loading` option to a component whose root is a `Modal` or `HeadlessModal` component:

::: code-group

```vue [Vue]
<!-- LoadingModal.vue -->
<script setup>
import { Modal } from '@inertiaui/modal-vue'
</script>

<template>
    <Modal>
        <p class="text-sm text-gray-500">Loading...</p>
    </Modal>
</template>
```

```jsx [React]
// LoadingModal.jsx
import { Modal } from '@inertiaui/modal-react'

export default function LoadingModal() {
    return (
        <Modal>
            <p className="text-sm text-gray-500">Loading...</p>
        </Modal>
    )
}
```

:::

```js
import LoadingModal from './LoadingModal.vue'

putConfig('loading', LoadingModal)
```

The [headless entry](/headless-mode#headless-entry) has no built-in loading panel. Until you set the option, an instant modal opens there once its page arrives, like any other modal.

The `loading` prop of the `ModalRoot` component takes precedence over the option, for a [custom setup](/custom-app-mounting). In Vue, a `loading` slot on `ModalRoot` comes between the two, and renders inside the styled modal:

```js
h(ModalRoot, null, {
    default: () => h(App, props),
    loading: () => h('p', 'Loading...'),
})
```

The `ModalRoot` of the headless entry renders the slot as the loading panel itself, so its content needs a `HeadlessModal` at its root.

Only the props of the link or the visit reach the loading panel, as the page's `Modal` component isn't known until the page arrives. Props the page's `Modal` declares, such as `max-width` or `slideover`, apply once it shows, so set them on the link as well, or the modal changes its size when the page replaces the loading panel.

### Confirming Unsaved Changes

A [guard](/close-modal#unsaved-changes) asks the user before unsaved changes get lost, with the [`confirm`](/confirm-dialogs) function of the package by default, which opens the component of the `alertDialog` option once you [set one](/confirm-dialogs#your-own-dialog). To ask with something else, set the `confirm` option to a function that returns `true` when the user discards the changes, or a promise that resolves to it:

```js
putConfig('confirm', (message, { modal, reason }) => {
    return new Promise((resolve) => {
        openMyConfirmDialog({ message, onConfirm: () => resolve(true), onCancel: () => resolve(false) })
    })
})
```

The function receives the message of the guard, the modal, and the [reason](/close-modal#close-reasons) it would close. To ask with the browser's own dialog instead, return the answer of `window.confirm`:

```js
putConfig('confirm', (message) => window.confirm(message))
```

A reload or closing the tab always asks with the browser's own dialog, as browsers allow no other.

### Reading Configuration

You may read the current configuration with the `getConfig` function. It returns `null` for a key that isn't set:

::: code-group

```js [Vue]
import { getConfig } from '@inertiaui/modal-vue'

const navigate = getConfig('navigate')
const maxWidth = getConfig('modal.maxWidth')
const allConfig = getConfig()
```

```js [React]
import { getConfig } from '@inertiaui/modal-react'

const navigate = getConfig('navigate')
const maxWidth = getConfig('modal.maxWidth')
const allConfig = getConfig()
```

:::

### Resetting Configuration

To reset the configuration to the defaults, use the `resetConfig` function:

::: code-group

```js [Vue]
import { resetConfig } from '@inertiaui/modal-vue'

resetConfig()
```

```js [React]
import { resetConfig } from '@inertiaui/modal-react'

resetConfig()
```

:::

## Server-Side Configuration

Sometimes the server decides how a modal opens, such as for the row actions of a table. To build the options on the server, you may use `ModalVisit` and `ModalConfig`. On Laravel PHP, their `toArray` output matches the options of the `visitModal` function. On Laravel Rust and Laravel Go, they encode to the same JSON. Either way, you may pass them to the frontend as a prop:

::: code-group

```php [Laravel PHP]
use InertiaUI\Modal\ModalConfig;
use InertiaUI\Modal\ModalVisit;

return Inertia::render('Users/Index', [
    'users' => User::paginate(),
    'editModal' => ModalVisit::make()
        ->navigate()
        ->config(
            ModalConfig::make()
                ->slideover()
                ->maxWidth('xl')
        ),
]);
```

```rust [Laravel Rust]
use inertiaui_modal::{ModalConfig, ModalVisit};
use laravel::inertia::{self, Page, props};

use crate::models::User;

pub async fn index() -> laravel::Result<Page> {
    let users = User::query()
        .order_by(User::id)
        .paginate(15)
        .await?;

    Ok(inertia::render("Users/Index", props! {
        users,
        editModal => ModalVisit::new()
            .navigate(true)
            .config(
                ModalConfig::new()
                    .slideover()
                    .max_width("xl")
            ),
    }))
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

func Index(r *web.Request) *web.Response {
	users, err := model.Query[models.User]().OrderBy("id").Paginate(r, r.Page(15))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Users/Index", inertia.Props{
		"users": users,
		"editModal": modal.NewVisit().
			Navigate().
			Config(
				modal.NewConfig().
					Slideover().
					MaxWidth("xl"),
			),
	})
}
```

:::

On the page, pass the prop to `visitModal` as its options. Options you didn't set on the server arrive as `null`, so they keep their defaults:

```js
visitModal(`/users/${user.id}/edit`, props.editModal)
```

### `ModalVisit` Methods

The `ModalVisit` class has the `method`, `data`, `headers`, `queryStringArrayFormat`, `navigate`, `replace`, `instant`, `progress`, and `config` methods, which set the `visitModal` options of the same name. Calling `navigate`, `replace`, or `instant` without an argument turns the option on. See [Visit Options](#visit-options) for what these three do.

The `progress` method sets the delay of the [progress bar](#progress-bar) in milliseconds. To hide the progress bar for the visit, pass `false`:

::: code-group

```php [Laravel PHP]
use InertiaUI\Modal\ModalVisit;

$visit = ModalVisit::make()->progress(delay: 500);

$quiet = ModalVisit::make()->progress(false);
```

```rust [Laravel Rust]
use std::time::Duration;

use inertiaui_modal::ModalVisit;

let visit = ModalVisit::new().progress_delay(Duration::from_millis(500));

let quiet = ModalVisit::new().without_progress();
```

```go [Laravel Go]
# import (
# 	"time"
#
# 	modal "github.com/inertiaui/modal/go"
# )
#
# func _() {
visit := modal.NewVisit().ProgressDelay(500 * time.Millisecond)

quiet := modal.NewVisit().WithoutProgress()
# 	_, _ = visit, quiet
# }
```

:::

The `config` method accepts a `ModalConfig`. On Laravel PHP, it also accepts a closure, which receives a new `ModalConfig`:

```php
use InertiaUI\Modal\ModalConfig;
use InertiaUI\Modal\ModalVisit;

$visit = ModalVisit::make()
    ->config(fn (ModalConfig $config) => $config
        ->slideover()
        ->left()
    );
```

### `ModalConfig` Methods

The `ModalConfig` class has a method for each of the [available props](#available-props) except `portal`, such as `closeOnEscape` for the `close-on-escape` prop. The `modal` and `slideover` methods set the type. The methods of the boolean props, such as `closeExplicitly` and `swipeToClose`, take a boolean, and turn the option on when you call them without an argument. The other methods take the following values:

| Method | Value |
| --- | --- |
| `initialFocus`, `finalFocus` | A CSS selector |
| `maxWidth` | A width from `sm` to `7xl`, or `full` |
| `fullscreenBelow`, `sheetBelow` | A breakpoint from `sm` to `2xl`, or `false` |
| `position` | A `ModalPosition` enum, such as `ModalPosition::Left` |
| `role` | `ModalRole::Dialog` or `ModalRole::AlertDialog` |
| `scroll` | `ModalScroll::Outside` or `ModalScroll::Inside` |
| `stack` | The name of a [stack style](#stack) |
| `reloadOnClose` | A boolean, or the props to reload as the `only` or `except` argument, such as `reloadOnClose(only: ['invoices'])` |
| `partClass` | A part and its classes, as a string or a list, or `null` |
| `partClasses` | An array of classes by part |

The `maxWidth`, `fullscreenBelow`, and `sheetBelow` methods throw an `InvalidArgumentException` for any other value. The `top`, `center`, `bottom`, `left`, and `right` methods are shortcuts for `position`. A slideover takes every position except `center`.

### Laravel Rust and Laravel Go

The Laravel Rust crate and the Laravel Go module have the same methods, in snake case on Laravel Rust and in Pascal case on Laravel Go. A few of them work differently:

| Laravel PHP | Laravel Rust | Laravel Go |
| --- | --- | --- |
| `ModalConfig::make()` | `ModalConfig::new()` | `modal.NewConfig()` |
| `navigate()` | `navigate(true)` | `Navigate()` |
| `closeExplicitly()` | `close_explicitly(true)` | `CloseExplicitly()` |
| `sheetBelow(false)` | `without_sheet_below()` | `WithoutSheetBelow()` |
| `fullscreenBelow(false)` | `without_fullscreen_below()` | `WithoutFullscreenBelow()` |
| `position(ModalPosition::Left)` | `position(ModalPosition::Left)` | `Position(modal.PositionLeft)` |
| `progress(delay: 500)` | `progress_delay(Duration::from_millis(500))` | `ProgressDelay(500 * time.Millisecond)` |
| `progress(false)` | `without_progress()` | `WithoutProgress()` |
| `partClasses(['panel' => 'p-8'])` | `part_classes([("panel", "p-8")])` | `PartClasses(map[string]string{"panel": "p-8"})` |
| `partClass('panel', null)` | `without_part_class("panel")` | `WithoutPartClass("panel")` |
| `reloadOnClose(only: ['invoices'])` | `reload_on_close_only(["invoices"])` | `ReloadOnCloseOnly("invoices")` |
| `reloadOnClose(except: ['activity'])` | `reload_on_close_except(["activity"])` | `ReloadOnCloseExcept("activity")` |

On Laravel Rust, each boolean method takes its value. The `ModalRole` and `ModalScroll` enums work like `ModalPosition`, such as `modal.ScrollInside` on Laravel Go. Instead of throwing an `InvalidArgumentException`, Laravel Rust and Laravel Go panic for an invalid width or breakpoint.

To configure a [stack-wide reload](#reload-on-close) on the server, you may combine `reload_on_close_all` with the partial reload methods on Laravel Rust, or `ReloadOnCloseAll` on Laravel Go. The `close_on_reload_error` and `CloseOnReloadError` methods opt in to closing reloaded modals for selected HTTP statuses. On Laravel PHP, pass the options to the `ModalConfig` constructor:

::: code-group

```php [Laravel PHP]
use InertiaUI\Modal\ModalConfig;

$config = new ModalConfig(reloadOnClose: [
    'all' => true,
    'only' => ['appointments'],
    'closeOnError' => [404],
]);
```

```rust [Laravel Rust]
use inertiaui_modal::ModalConfig;

let config = ModalConfig::new()
    .reload_on_close_all()
    .reload_on_close_only(["appointments"])
    .close_on_reload_error([404]);
```

```go [Laravel Go]
# import modal "github.com/inertiaui/modal/go"
#
# func _() {
config := modal.NewConfig().
	ReloadOnCloseAll().
	ReloadOnCloseOnly("appointments").
	CloseOnReloadError(404)
# 	_ = config
# }
```

:::

Automatic closing is off by default. The error status applies to the reloaded modals, and the base page keeps its usual error handling. Calling `reload_on_close(false)` or `ReloadOnClose(false)` clears the reload options.

On Laravel PHP, the `ModalVisit` and `ModalConfig` classes also have a `new` method, which works like `make`.
