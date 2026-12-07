import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { build } from 'vite'

// Use the Tailwind plugin, the pages and the styles of the repository's PHP demo app.
const demo = createRequire(new URL('../../../../demo-app/package.json', import.meta.url))
const { default: tailwindcss } = await import(pathToFileURL(demo.resolve('@tailwindcss/vite')).href)
const path = (relative) => fileURLToPath(new URL(relative, import.meta.url))

await build({
    configFile: false,
    root: path('.'),
    base: '/build/',
    plugins: [vue(), tailwindcss()],
    resolve: {
        alias: {
            '@inertiaui/modal-vue': path('../../../../vue/dist/inertiaui-modal.js'),
        },
        dedupe: ['vue', '@inertiajs/vue3', '@inertiajs/core'],
    },
    build: {
        outDir: path('../public/build'),
        emptyOutDir: true,
        rolldownOptions: {
            input: path('app.ts'),
            output: { entryFileNames: 'app.js', assetFileNames: '[name][extname]' },
        },
    },
})
