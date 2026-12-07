# Styling

Modals and slideovers look like the Dialog and Sheet of the Laravel starter kits, which use [shadcn/ui](https://ui.shadcn.com). Their colors, radius, shadow, padding, and widths come from theme tokens that you may override in your CSS. To change a single modal, use the [configuration](/configuration) props instead.

## Setup

Inertia Modal requires Tailwind CSS 4.3 or later. The package ships two CSS files: `theme.css` with the tokens and their defaults, and `shadcn.css` for apps built on a Laravel starter kit.

### Theme

Import the theme in your application CSS, after Tailwind itself:

::: code-group

```css [Vue]
@import 'tailwindcss';
@import '@inertiaui/modal-vue/theme.css';
```

```css [React]
@import 'tailwindcss';
@import '@inertiaui/modal-react/theme.css';
```

:::

The theme tells Tailwind to scan the package's built components, so your CSS needs no `@source` line for Inertia Modal.

### Laravel Starter Kits

Apps built on a Laravel starter kit should also import `shadcn.css`, after the theme. It maps the tokens onto the kit's `--background`, `--foreground`, `--muted-foreground`, `--border`, `--destructive`, and `--radius` variables, so the modals follow the kit's colors, radius, and dark mode:

::: code-group

```css [Vue]
@import 'tailwindcss';
@import '@inertiaui/modal-vue/theme.css';
@import '@inertiaui/modal-vue/shadcn.css';
```

```css [React]
@import 'tailwindcss';
@import '@inertiaui/modal-react/theme.css';
@import '@inertiaui/modal-react/shadcn.css';
```

:::

The backdrop, shadow, and padding of the theme already match the kits. The focus ring keeps the theme's blue, as the kit's `--ring` color is too faint for a 2px ring.

## Theming

The theme follows the Inertia UI convention of Tailwind theme variables, prefixed with `iui-modal`. This part covers dark mode, the tokens, the widths, and the heights of slideovers and sheets.

### Dark Mode

The tokens switch to their dark values under your app's Tailwind `dark` variant. By default, that's the `prefers-color-scheme` media query. Apps that configure a selector instead, such as `&:where(.dark, .dark *)` or the `&:is(.dark *)` of the Laravel starter kits, get dark modals under that selector without further setup.

### Theme Tokens

The theme defines the following tokens:

| Token | Light default | Dark default |
| --- | --- | --- |
| `--color-iui-modal-backdrop` | `rgb(0 0 0 / 0.8)` | `rgb(0 0 0 / 0.8)` |
| `--color-iui-modal-surface` | white | `neutral-950` |
| `--color-iui-modal-foreground` | `neutral-950` | `neutral-50` |
| `--color-iui-modal-muted-foreground` | `neutral-500` | `neutral-400` |
| `--color-iui-modal-border` | `neutral-200` | `neutral-800` |
| `--color-iui-modal-close` | The foreground at 70% | The foreground at 70% |
| `--color-iui-modal-close-hover` | The foreground | The foreground |
| `--color-iui-modal-ring` | `blue-500` | `blue-400` |
| `--color-iui-modal-ring-offset` | The surface | The surface |
| `--color-iui-modal-destructive` | `red-600` | `red-900` |
| `--radius-iui-modal` | `0.625rem` | `0.625rem` |
| `--shadow-iui-modal` | Tailwind's `shadow-lg` | Tailwind's `shadow-lg` |
| `--spacing-iui-modal-padding` | `1.5rem` | `1.5rem` |
| `--spacing-iui-modal-slideover-padding` | `1rem` | `1rem` |
| `--container-iui-modal-sm` to `--container-iui-modal-7xl` | Tailwind's container scale | Tailwind's container scale |
| `--container-iui-modal-full` | `100%` | `100%` |

[Tailwind theme variable namespaces](https://tailwindcss.com/docs/theme#theme-variable-namespaces) turn these tokens into utility classes. For example, `--color-iui-modal-surface` generates `bg-iui-modal-surface`, `--radius-iui-modal` generates `rounded-iui-modal`, and `--spacing-iui-modal-padding` generates `p-iui-modal-padding`. You may use these utilities in your own [part classes](#part-classes), so a custom panel still follows the theme.

### Customizing Tokens

To customize a token, override it in your application CSS, after the imports. Dark mode sets its own values, so override the dark value under `.dark` as well:

```css
:root {
    --color-iui-modal-surface: var(--color-stone-50);
    --color-iui-modal-ring: var(--color-emerald-500);
    --radius-iui-modal: 1rem;
}

.dark {
    --color-iui-modal-surface: var(--color-stone-900);
    --color-iui-modal-ring: var(--color-emerald-400);
}
```

You may also override tokens on a wrapper element, so they only apply to the modals inside it.

The example below applies a few presets of tokens. Pick one and open the modal:

<LiveExample path="/theme" :height="480" />

### Widths

Each `maxWidth` value reads its width from a `--container-iui-modal-*` token:

| `maxWidth` | Token | Default |
| --- | --- | --- |
| `sm` | `--container-iui-modal-sm` | `24rem` |
| `md` | `--container-iui-modal-md` | `28rem` |
| `lg` | `--container-iui-modal-lg` | `32rem` |
| `xl` | `--container-iui-modal-xl` | `36rem` |
| `2xl` | `--container-iui-modal-2xl` | `42rem` |
| `3xl` | `--container-iui-modal-3xl` | `48rem` |
| `4xl` | `--container-iui-modal-4xl` | `56rem` |
| `5xl` | `--container-iui-modal-5xl` | `64rem` |
| `6xl` | `--container-iui-modal-6xl` | `72rem` |
| `7xl` | `--container-iui-modal-7xl` | `80rem` |
| `full` | `--container-iui-modal-full` | `100%` |

Modals default to `lg` and slideovers to `sm`. Redefining a token changes what its value means for every modal, so the following makes each `xl` modal 40rem wide:

<LiveExample path="/sizes" :height="380" />

```css
:root {
    --container-iui-modal-xl: 40rem;
}
```

On screens narrower than Tailwind's `sm` breakpoint, a modal takes the full width, minus the margin around it. The [`fullscreen`](/configuration#fullscreen) and [`fullscreen-below`](/configuration#fullscreen-below) options remove that margin too, along with the radius, border, and shadow of the panel.

### Slideover Height

A slideover at the `top` or `bottom` spans the width of the screen and takes its height from its content, up to the `--iui-modal-slideover-max-height` variable, `80vh` by default, like the Drawer of shadcn/ui. A taller slideover scrolls its body inside. You may override it like the tokens:

```css
:root {
    --iui-modal-slideover-max-height: 60vh;
}
```

### Sheet Height

A [bottom sheet](/configuration#sheet-below) takes its height from its content as well, up to the `--iui-modal-sheet-max-height` variable, `85dvh` by default, so a strip of the page shows above it. A taller sheet scrolls its body inside:

```css
:root {
    --iui-modal-sheet-max-height: 90dvh;
}
```

## Part Classes

The [theme tokens](#theme-tokens) change every modal at once. To change the classes of one part of a modal, such as its panel or title, you may pass a map of classes to the `part-classes` prop. Each part's classes replace the default classes they conflict with, so `p-8` replaces the padding token and `rounded-2xl` replaces the radius, while the other defaults stay:

::: code-group

```vue [Vue]
<template>
    <ModalLink
        href="/users/create"
        :part-classes="{ panel: 'rounded-2xl p-8', title: 'text-2xl' }"
    >
        Create User
    </ModalLink>
</template>
```

```jsx [React]
export default function UserIndex() {
    return (
        <ModalLink
            href="/users/create"
            partClasses={{ panel: 'rounded-2xl p-8', title: 'text-2xl' }}
        >
            Create User
        </ModalLink>
    )
}
```

:::

Like the other [modal props](/configuration#available-props), you may also pass it to the `Modal` component or in the `config` option of the `visitModal` function. Pick a preset in the example below and open the modal:

<LiveExample path="/parts" :height="480" />

### Available Parts

The `part-classes` prop takes the following parts:

| Part | Element |
| --- | --- |
| `panel` | The panel, with its background, text color, border, radius, shadow, and padding |
| `header` | The [header](/modal-layout#header-and-footer) around the title and description |
| `title` | The [title](/basic-usage#title-and-description) of the modal |
| `description` | The description of the modal |
| `body` | The element around the content of a modal with a header, a footer, or [inside scroll](/configuration#scroll) |
| `footer` | The footer of the modal |
| `closeButton` | The close button |
| `sheetHandle` | The grab handle at the top of a [bottom sheet](/configuration#sheet-below) |

The `header`, `title`, `description`, and `footer` parts also style the `ModalHeader`, `ModalTitle`, `ModalDescription`, and `ModalFooter` components you render yourself. The classes you pass to those components win over the part classes.

### Merging Part Classes

Inertia Modal resolves the conflicts with [tailwind-merge](https://github.com/dcastil/tailwind-merge), which also knows the theme's utilities, such as `p-iui-modal-padding` and `rounded-iui-modal`. Classes that don't conflict with a default, such as `ring-2`, are added to it.

The part classes of the configuration, the `Modal` component, and the link or visit merge by part. A part set on the link replaces the classes the component or the configuration sets for the same part, while their other parts stay. To bring back the default classes of a part, set it to `null`:

```vue
<template>
    <ModalLink href="/users/create" :part-classes="{ title: null }">
        Create User
    </ModalLink>
</template>
```

### Every Modal

To set the part classes of every modal or every slideover, pass them to the `putConfig` function:

```js
import { putConfig } from '@inertiaui/modal-vue'

putConfig('modal.partClasses', {
    panel: 'rounded-2xl',
    title: 'text-xl',
})

putConfig('slideover.partClasses', {
    panel: 'p-6',
})
```

### Server-Side Part Classes

On the server, the `partClasses` method of `ModalConfig` sets the classes of several parts. On Laravel PHP, a part may also take a list of classes:

::: code-group

```php [Laravel PHP]
use InertiaUI\Modal\ModalConfig;

$config = ModalConfig::make()->partClasses([
    'panel' => 'rounded-2xl p-8',
    'title' => ['text-2xl', 'tracking-tight'],
]);
```

```rust [Laravel Rust]
use inertiaui_modal::ModalConfig;

let config = ModalConfig::new().part_classes([
    ("panel", "rounded-2xl p-8"),
    ("title", "text-2xl tracking-tight"),
]);
```

```go [Laravel Go]
# import modal "github.com/inertiaui/modal/go"
#
# func _() {
config := modal.NewConfig().PartClasses(map[string]string{
	"panel": "rounded-2xl p-8",
	"title": "text-2xl tracking-tight",
})
# 	_ = config
# }
```

:::

The `partClass` method sets one part. Calling it again for the same part replaces its classes, and `null` removes them, so the frontend's part classes apply:

::: code-group

```php [Laravel PHP]
use InertiaUI\Modal\ModalConfig;

$config = ModalConfig::make()
    ->partClass('panel', 'rounded-2xl p-8')
    ->partClass('title', null);
```

```rust [Laravel Rust]
use inertiaui_modal::ModalConfig;

let config = ModalConfig::new()
    .part_class("panel", "rounded-2xl p-8")
    .without_part_class("title");
```

```go [Laravel Go]
# import modal "github.com/inertiaui/modal/go"
#
# func _() {
config := modal.NewConfig().
	PartClass("panel", "rounded-2xl p-8").
	WithoutPartClass("title")
# 	_ = config
# }
```

:::

## Animations

A modal fades in and scales up from 95% over 200 ms, like the Dialog of the starter kits. A slideover slides in from its side over 300 ms and out over 200 ms, with an easing that starts fast and settles softly, so it feels as quick as a modal while it travels further. The backdrop fades in and out over 150 ms. The durations and easing come from the following variables:

| Variable | Default | Description |
| --- | --- | --- |
| `--iui-modal-duration` | `200ms` | How long a modal takes to fade and scale in and out |
| `--iui-modal-easing` | `ease` | The easing of a modal |
| `--iui-modal-slideover-duration-in` | `300ms` | How long a slideover takes to slide in |
| `--iui-modal-slideover-duration-out` | `200ms` | How long a slideover takes to slide out |
| `--iui-modal-slideover-easing` | `cubic-bezier(0.32, 0.72, 0, 1)` | The easing of a slideover |
| `--iui-modal-backdrop-duration` | `150ms` | How long the backdrop takes to fade in and out |

The durations take milliseconds or seconds, such as `300ms` or `0.3s`, and the easings take any CSS easing function. Inertia Modal reads them each time a modal opens or closes, so you may override them like the tokens. It reads the modal and slideover variables from the panel, so you may also set those on a wrapper element, or for one modal in the classes of its `panel` [part](#part-classes), such as `[--iui-modal-duration:300ms]`. The backdrop, which all modals share, reads its duration from its own element.

For example, to shorten the animation of modals and give slideovers the timing of the Sheet of the starter kits:

```css
:root {
    --iui-modal-duration: 150ms;
    --iui-modal-slideover-duration-in: 500ms;
    --iui-modal-slideover-duration-out: 300ms;
    --iui-modal-slideover-easing: ease-in-out;
}
```

A [bottom sheet](/configuration#sheet-below) slides in and out like a slideover at the bottom. A panel the user [swipes](/configuration#swipe-to-close) away leaves from where the finger let go, as fast as the swipe and at most as long as `--iui-modal-slideover-duration-out`, with the easing of `--iui-modal-stack-easing`. A panel that stays open springs back the same way.

A panel pulses for 300 ms, scaling up by 2% and back, once the `Esc` key, a click outside, or a swipe doesn't close its modal. See [Prevented Closes](/close-modal#styling-the-pulse) to style it yourself.

Modals and the backdrop sit at a z-index of 50. For users who prefer reduced motion, modals open and close without animations, the panel doesn't pulse, and the modals beneath the top one take their [stacked look](#stacked-modals) at once.

### Animation Hooks

The panel and the backdrop have a `data-state` attribute, which is `open` while the modal is open, and `closed` while it plays its leave animation. You may use it to style them in your own CSS:

```css
.im-modal-content[data-state='closed'] {
    pointer-events: none;
}
```

To run code once a modal has finished its enter animation, such as drawing a chart that needs the final size of the panel, listen to the [`after-enter`](/basic-usage#modal-events) event. The `after-leave` event fires once the leave animation has finished and the modal has left the page.

## Stacked Modals

While another modal is open on top of a modal, the modal beneath takes its [stack style](/configuration#stack). By default, it cascades: it shrinks and moves until its edge shows past the modal in front. A modal that opens on top of another rises into place with the same duration and easing, and turns opaque early, so the panels don't show through each other. A slideover beneath another slideover moves in step with it, with the durations and easing of the slideovers, and rounds its corners as it moves back. The theme draws the styles with the following variables:

| Variable | Default | Description |
| --- | --- | --- |
| `--iui-modal-stack-scale` | `0.05` | How much a cascading modal shrinks per level |
| `--iui-modal-stack-peek` | `1rem` | How far the edge of a cascading or dimmed modal shows past the modal in front |
| `--iui-modal-stack-shade` | `0.08` | How much a cascading modal darkens per level |
| `--iui-modal-stack-dim` | `0.5` | How much the `dim` style darkens a modal |
| `--iui-modal-stack-blur` | `4px` | The blur of the `blur` style |
| `--iui-modal-stack-duration` | `400ms` | How long a modal takes to change to its stacked look and back |
| `--iui-modal-stack-easing` | `cubic-bezier(0.32, 0.72, 0, 1)` | The easing of a modal as it changes to its stacked look and back |

You may override them like the tokens, such as for a tighter cascade:

```css
:root {
    --iui-modal-stack-scale: 0.03;
    --iui-modal-stack-peek: 0.75rem;
}
```

### Custom Stack Styles

The panel of each modal has a `data-stack` attribute with its stack style. While other modals are open on top of it, the panel also has a `data-stack-depth` attribute with their number. Inertia Modal sets two variables on each panel as well:

| Variable | Value |
| --- | --- |
| `--iui-modal-stack-depth` | The number of modals open on top of it, `0` for the top modal |
| `--iui-modal-stack-offset` | How much further than the peek a cascading or dimmed panel moves, so its edge clears a larger modal in front of it |

With these, you may write a stack style of your own. Pass its name to the [`stack`](/configuration#stack) prop or option, and style it in your CSS. The panel already transitions its `translate`, `scale`, `filter`, `opacity`, and `border-radius`:

```css
.im-modal-content[data-stack='aside'][data-stack-depth] {
    translate: calc(-2rem * var(--iui-modal-stack-depth)) 0;
    opacity: 0.6;
}
```

Modals use the `im-modal-content` class and slideovers use the `im-slideover-content` class, so a style for both selects both classes.

## Available Classes

The elements of a modal have their own class names, so you may target them in your CSS. All classes have the `im-` prefix to avoid conflicts with your own classes:

| Class | Description |
| --- | --- |
| `im-dialog` | The dialog element, a native `<dialog>` or a `<div>` depending on `useNativeDialog` |
| `im-modal-dialog` | The dialog element of a modal |
| `im-slideover-dialog` | The dialog element of a slideover |
| `im-modal-container` | The screen-filling container for the modal |
| `im-modal-positioner` | The container that positions the modal |
| `im-modal-wrapper` | The container that sets the maximum width of the modal |
| `im-modal-content` | The modal panel |
| `im-modal-header` | The [header](/modal-layout#header-and-footer) of the modal |
| `im-modal-title` | The [title](/basic-usage#title-and-description) of the modal |
| `im-modal-description` | The description of the modal |
| `im-modal-body` | The element around the content of a modal with a header, a footer, or [inside scroll](/configuration#scroll), which scrolls inside |
| `im-modal-footer` | The footer of the modal |
| `im-slideover-container` | The screen-filling container for the slideover |
| `im-slideover-positioner` | The container that positions the slideover |
| `im-slideover-wrapper` | The container that sets the maximum width of the slideover |
| `im-slideover-content` | The slideover panel |
| `im-slideover-header` | The header of the slideover |
| `im-slideover-title` | The title of the slideover |
| `im-slideover-description` | The description of the slideover |
| `im-slideover-body` | The element around the content of a slideover with a header, a footer, or inside scroll, which slideovers have by default |
| `im-slideover-footer` | The footer of the slideover |
| `im-sheet-handle` | The grab handle at the top of a [bottom sheet](/configuration#sheet-below) |
| `im-close-button` | The close button |
| `im-modal-portal` | The element in the dialog that [popovers and dropdowns](/modal-layout#popovers-and-dropdowns) may render into |
| `im-backdrop` | The backdrop behind the modals |
| `im-loading` | The pulsing lines of the default [loading panel](/configuration#loading-panel) |
| `im-skeleton` | The default [skeleton](/base-route-url#skeleton) beneath a modal you open with its URL |

The dialog element has `data-inertiaui-modal-id` and `data-inertiaui-modal-index` attributes. While the modal has a title or description, its `aria-labelledby` and `aria-describedby` attributes point to them. The `<div>` dialog has a `role` attribute with the modal's [role](/configuration#role), and the native `<dialog>` has one for `alertdialog` only. The panel has a `data-position` attribute with the modal's [position](/configuration#position), which the default slideover classes use to put the border on the inner side, such as `data-[position=left]:border-r`, and the `data-stack` and `data-stack-depth` attributes of [stacked modals](#stacked-modals). Its `data-inertiaui-modal-entered` attribute turns `true` once the enter animation has finished, and it has a `data-close-prevented` attribute while it [pulses](/close-modal#styling-the-pulse). While the modal shows as a [bottom sheet](/configuration#sheet-below), the panel has a `data-sheet` attribute and its `data-position` is `bottom`, and while the user [swipes](/configuration#swipe-to-close) it, it has a `data-swiping` attribute. The panel and the backdrop have a `data-state` attribute, `open` or `closed`, as described in [Animation Hooks](#animation-hooks).

### Open Modals

While a [blocking](/configuration#blocking) modal is open, the `<html>` element has a `data-inertiaui-modal-open` attribute. It stays while you close a modal on top of another one, and goes once the last one closes. Modals that leave the page interactive don't set it. You may use it to hide elements that would show above the backdrop, such as a chat widget:

```css
html[data-inertiaui-modal-open] #chat-widget {
    display: none;
}
```

To react in JavaScript, such as to pause a video, you may watch the attribute with a `MutationObserver`.

### Fixed Elements

While a blocking modal is open, the page doesn't scroll. On systems that show a scrollbar next to the page, such as Windows, the scrollbar goes away, and the backdrop covers the whole window, including the strip where the scrollbar was. The page keeps its width, so its content doesn't move.

Elements with `position: fixed` are laid out against the window instead, so a header that spans its width grows by the width of the scrollbar, and a button anchored to its right edge moves by it. While the scrollbar is gone, the `<html>` element has the `--iui-scroll-lock-gap` variable with its width. To keep such elements in place, add the variable to their padding or offset:

```css
.site-header {
    padding-right: calc(1rem + var(--iui-scroll-lock-gap, 0px));
}

.help-button {
    right: calc(1rem + var(--iui-scroll-lock-gap, 0px));
}
```

Without a scrollbar next to the page, such as on macOS by default and on phones, the variable isn't set, so the fallback of `0px` applies.

### Backdrop

All modals share one backdrop, which shows while a [blocking](/configuration#blocking) modal is open. Stacking modals doesn't darken the page further. To change its color, set the `--color-iui-modal-backdrop` token. The native dialog's own `::backdrop` stays transparent, so you don't need to style it.
