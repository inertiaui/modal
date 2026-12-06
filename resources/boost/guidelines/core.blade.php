{{-- Inertia Modal Guidelines for AI Code Assistants --}}
{{-- Source: https://inertiaui.com/inertia-modal/docs/v4/introduction --}}
{{-- License: MIT | (c) Inertia UI --}}

## Inertia Modal

- `inertiaui/modal` opens any Laravel route in a modal or slideover: the controller returns `Inertia::modal()` instead of `Inertia::render()`, and the frontend opens the route with `ModalLink` or `visitModal()`. It supports Vue and React.
- This app uses Inertia Modal 4, which requires Inertia 3.11 or later. APIs from 3.x, such as `renderApp`, `ModalStackProvider`, `back_from_modal()`, and Axios for forms in nested modals, no longer exist.
- Always activate the `inertia-modal-development` skill when working with modal routes, `Inertia::modal()`, `closeModal()`, the `ModalLink`, `Modal`, or `HeadlessModal` components, `useModal`, `visitModal`, `withModal`, modal configuration or styling, or any code that imports `@inertiaui/modal-vue` or `@inertiaui/modal-react`.
