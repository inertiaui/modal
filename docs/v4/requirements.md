# Requirements

Inertia Modal 4.x requires Inertia.js 3.11 or later with Vue, or 3.12 or later with React. It's the only supported version, as older versions no longer receive bug fixes or security fixes:

| Inertia Modal | Inertia.js | Laravel | Status |
|---------------|------------|---------|--------|
| **4.x** | **3.11+ with Vue, 3.12+ with React** | 12+ | **Supported** |
| 3.x | v3 | 12+ | Unsupported ([docs](/v3/introduction)) |
| 2.x | v2 | 11.11+ | Unsupported ([docs](/v2/introduction)) |
| 0.x | v1 | - | Unsupported |

::: warning Version Matching
Inertia Modal 4.x doesn't work with Inertia.js v2. [Inertia Modal 2.x](/v2/introduction) still works with Inertia.js v2, but it no longer receives updates.
:::

## Backend

Inertia Modal works with Laravel PHP, Laravel Rust, and Laravel Go. On Laravel PHP, it requires:

- PHP 8.3+
- Laravel 12 or Laravel 13
- Inertia Laravel 3.8+

On Laravel Rust, it requires:

- Rust 1.99+
- Laravel Rust 0.1, 0.2, 0.3, or 0.4, with its `inertia` feature

On Laravel Go, it requires:

- Go 1.27+
- Laravel Go 0.1 or 0.2

## Frontend

The Vue and React packages require Tailwind CSS 4.3 or later, and the Inertia adapter of their framework:

- **React**: React 19+ with `@inertiajs/react` 3.12+
- **Vue**: Vue 3.5+ with `@inertiajs/vue3` 3.11+

## TypeScript Support

Both the React and Vue packages include TypeScript type definitions. They ship as ES modules only. You may import the types from the packages:

::: code-group

```ts [Vue]
import type { BeforeCloseEvent, ModalConfig, ModalTypeConfig, VisitOptions } from '@inertiaui/modal-vue'
```

```ts [React]
import type { BeforeCloseEvent, ModalConfig, ModalTypeConfig, VisitOptions } from '@inertiaui/modal-react'
```

:::

The `ModalInstance` type describes the modal that `visitModal` resolves to. Each package also exports the types of its own components, such as `HeadlessModalSlotProps` in Vue and `HeadlessModalRenderProps` in React.
