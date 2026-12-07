// Load first: Inertia's router must find the in-memory history in place.
import './history.js'
import './app.css'
import './routes.js'
import { createInertiaApp } from '@inertiajs/vue3'
import { putConfig, withModal } from '@inertiaui/modal-vue'

import AppSkeleton from './components/AppSkeleton.vue'
import { client, visit } from './server/inertia.js'

const pages = import.meta.glob('./pages/**/*.vue')

// Follow the light or dark mode of the docs page around the example.
const root = parent === window ? null : parent.document.documentElement
const syncTheme = () =>
    document.documentElement.classList.toggle('dark', root?.classList.contains('dark') ?? matchMedia('(prefers-color-scheme: dark)').matches)

syncTheme()

if (root) {
    new MutationObserver(syncTheme).observe(root, { attributes: true, attributeFilter: ['class'] })
}

putConfig('skeleton', AppSkeleton)

createInertiaApp({
    // history.js already moved the iframe to the path the docs page asks for
    page: await visit(location.pathname + location.search),
    http: client,
    resolve: (name) => pages[`./pages/${name}.vue`](),
    withApp: withModal,
    progress: { color: '#737373' },
})
