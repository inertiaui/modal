import '../../../../demo-app/resources/css/app.css'
import { createInertiaApp } from '@inertiajs/vue3'
import { withModal } from '@inertiaui/modal-vue'
import { createApp, h, type DefineComponent } from 'vue'

// The pages of the issue scenarios in demo-app/routes/issues.php, which this app serves as well.
const directory = '../../../../demo-app/resources/js/Pages/'
const pages = import.meta.glob<DefineComponent>('../../../../demo-app/resources/js/Pages/Issues/*.vue', { eager: true, import: 'default' })

createInertiaApp({
    resolve: (name) => {
        const page = pages[`${directory}${name}.vue`]
        if (page) return page
        throw new Error(`Unknown Inertia page: ${name}`)
    },
    title: (title) => (title ? `${title} · Inertia Modal for Laravel Rust` : 'Inertia Modal for Laravel Rust'),
    progress: { color: '#4B5563' },
    setup({ el, App, props, plugin }) {
        const app = createApp({ render: () => h(App, props) }).use(plugin)
        withModal(app)
        app.mount(el)
    },
})
