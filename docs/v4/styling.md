# Styling

Modals and slideovers look like the Dialog and Sheet of the Laravel starter kits, which use [shadcn/ui](https://ui.shadcn.com). Their colors, radius, shadow, padding, and widths come from theme tokens that you may override in your CSS. To change a single modal, use the [configuration](/v4/configuration) props instead.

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

Apps built on a Laravel starter kit should also import `shadcn.css`, after the theme. It maps the tokens onto the kit's `--background`, `--foreground`, `--border`, and `--radius` variables, so the modals follow the kit's colors, radius, and dark mode:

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

The theme follows the Inertia UI convention of Tailwind theme variables, prefixed with `iui-modal`. This part covers dark mode, the tokens, and the widths.

### Dark Mode

The tokens switch to their dark values under your app's Tailwind `dark` variant. By default, that's the `prefers-color-scheme` media query. Apps that configure a selector instead, such as `&:where(.dark, .dark *)` or the `&:is(.dark *)` of the Laravel starter kits, get dark modals under that selector without further setup.

### Theme Tokens

The theme defines the following tokens:

| Token | Light default | Dark default |
| --- | --- | --- |
| `--color-iui-modal-backdrop` | `rgb(0 0 0 / 0.8)` | `rgb(0 0 0 / 0.8)` |
| `--color-iui-modal-surface` | white | `neutral-950` |
| `--color-iui-modal-foreground` | `neutral-950` | `neutral-50` |
| `--color-iui-modal-border` | `neutral-200` | `neutral-800` |
| `--color-iui-modal-close` | The foreground at 70% | The foreground at 70% |
| `--color-iui-modal-close-hover` | The foreground | The foreground |
| `--color-iui-modal-ring` | `blue-500` | `blue-400` |
| `--color-iui-modal-ring-offset` | The surface | The surface |
| `--radius-iui-modal` | `0.625rem` | `0.625rem` |
| `--shadow-iui-modal` | Tailwind's `shadow-lg` | Tailwind's `shadow-lg` |
| `--spacing-iui-modal-padding` | `1.5rem` | `1.5rem` |
| `--spacing-iui-modal-slideover-padding` | `1rem` | `1rem` |
| `--container-iui-modal-sm` to `--container-iui-modal-7xl` | Tailwind's container scale | Tailwind's container scale |

[Tailwind theme variable namespaces](https://tailwindcss.com/docs/theme#theme-variable-namespaces) turn these tokens into utility classes. For example, `--color-iui-modal-surface` generates `bg-iui-modal-surface`, `--radius-iui-modal` generates `rounded-iui-modal`, and `--spacing-iui-modal-padding` generates `p-iui-modal-padding`. You may use these utilities in your own [panel classes](/v4/configuration#panel-classes), so a custom panel still follows the theme.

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

Modals default to `lg` and slideovers to `sm`. Redefining a token changes what its value means for every modal, so the following makes each `xl` modal 40rem wide:

```css
:root {
    --container-iui-modal-xl: 40rem;
}
```

## Animations

The animations follow the starter kits as well. A modal fades in and scales up from 95% over 200 ms, while its backdrop fades in over 150 ms. A slideover slides in over 500 ms and out over 300 ms. Modals sit at a z-index of 50.

<!-- TODO(adapter): confirm the durations, the 95% scale, and the z-index, and whether reduced motion skips the animations. -->

## Available Classes

The elements of a modal have their own class names, so you may target them in your CSS. All classes have the `im-` prefix to avoid conflicts with your own classes:

<!-- TODO(adapter): confirm or replace this table with the final markup hooks. It lists the class names of 3.x. -->

| Class | Description |
| --- | --- |
| `im-dialog` | The dialog element, a native `<dialog>` or a `<div>` depending on `useNativeDialog` |
| `im-close-button` | The close button |
| `im-backdrop` | The backdrop behind the modal, only rendered when `useNativeDialog` is `false` |
| `im-modal-container` | The screen-filling container for the modal |
| `im-modal-positioner` | The container that positions the modal |
| `im-modal-wrapper` | The container that sets the maximum width of the modal |
| `im-modal-content` | The modal content |
| `im-slideover-container` | The screen-filling container for the slideover |
| `im-slideover-positioner` | The container that positions the slideover |
| `im-slideover-wrapper` | The container that sets the maximum width of the slideover |
| `im-slideover-content` | The slideover content |

To change the backdrop, set the `--color-iui-modal-backdrop` token. It colors the backdrop of the native dialog as well as the `<div>` backdrop, so you don't need to style the `::backdrop` pseudo-element yourself.

<!-- TODO(adapter): confirm that the native dialog's ::backdrop uses --color-iui-modal-backdrop. -->
