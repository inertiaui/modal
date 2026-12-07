import { fileURLToPath } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// The example app of the live examples in the docs. VitePress copies the build from public/ into the docs,
// and the DocsExample component embeds it in an iframe, so its visits and modals keep to their own window.
export default defineConfig({
    root: fileURLToPath(new URL('.', import.meta.url)),
    base: '/inertia-modal/docs/playground/',
    plugins: [vue(), tailwindcss()],
    resolve: {
        alias: {
            '@inertiaui/modal-vue': fileURLToPath(new URL('../../vue/src/inertiauiModal.ts', import.meta.url)),
        },
        dedupe: ['vue', '@inertiajs/core', '@inertiajs/vue3'],
    },
    build: {
        outDir: fileURLToPath(new URL('../public/playground', import.meta.url)),
        emptyOutDir: true,
    },
})
