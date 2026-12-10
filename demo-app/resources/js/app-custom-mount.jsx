import './bootstrap'
import '../css/app.css'
import { createInertiaApp } from '@inertiajs/react'
import { ModalRoot, putConfig } from '@inertiaui/modal-react'
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers'
import { createRoot } from 'react-dom/client'

const appName = import.meta.env.VITE_APP_NAME || 'Laravel'

// Configure native dialog mode (defaults to true if not set)
if (import.meta.env.VITE_USE_NATIVE_DIALOG !== undefined) {
    putConfig({ useNativeDialog: import.meta.env.VITE_USE_NATIVE_DIALOG === 'true' })
}

createInertiaApp({
    title: (title) => `${title} - ${appName}`,
    resolve: (name) => resolvePageComponent(`./Pages/${name}.jsx`, import.meta.glob('./Pages/**/*.jsx')),
    setup({ el, App, props }) {
        createRoot(el).render(
            <ModalRoot>
                <App {...props} />
            </ModalRoot>,
        )
    },
    // The scenario of issue #317 runs without the progress bar
    progress: window.location.pathname.startsWith('/issues/317') ? false : { color: '#4B5563' },
})

if (window.location.pathname === '/props-from-config') {
    putConfig({
        type: 'slideover',
        slideover: {
            closeButton: false,
            closeExplicitly: true,
            maxWidth: '2xl',
            partClasses: { panel: 'min-h-screen bg-red-100 p-8' },
            position: 'left',
        },
    })
}
