import './bootstrap'
import '../css/app.css'
import { createInertiaApp } from '@inertiajs/react'
import { putConfig, withModal } from '@inertiaui/modal-react'

const appName = import.meta.env.VITE_APP_NAME || 'Laravel'

// Configure native dialog mode (defaults to true if not set)
if (import.meta.env.VITE_USE_NATIVE_DIALOG !== undefined) {
    putConfig({ useNativeDialog: import.meta.env.VITE_USE_NATIVE_DIALOG === 'true' })
}

createInertiaApp({
    title: (title) => `${title} - ${appName}`,
    // The scenario of issue #317 runs without the progress bar
    progress: window.location.pathname.startsWith('/issues/317') ? false : { color: '#4B5563' },
    withApp: withModal,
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
