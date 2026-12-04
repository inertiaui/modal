// Minimal Inertia + Inertia Modal bootstrap for the consumer smoke test.
//
// Deliberately tiny: the duplicate-Inertia bug is about how the package and its
// peers resolve and bundle in a real customer install, not about the starter's
// own UI. This mirrors the documented setup: withModal renders the modal stack
// inside Inertia's App.
import '../css/app.css'
import { createInertiaApp } from '@inertiajs/vue3'
import { withModal } from '@inertiaui/modal-vue'
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers'

createInertiaApp({
    resolve: (name) => resolvePageComponent(`./pages/${name}.vue`, import.meta.glob('./pages/**/*.vue')),
    withApp: withModal,
})
