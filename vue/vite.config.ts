import { resolve } from 'path'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'

export default defineConfig({
    plugins: [
        vue(),
        dts({
            processor: 'vue',
            insertTypesEntry: true,
            // The shared core in ../common is part of the package
            entryRoot: resolve(__dirname, '..'),
            include: ['src/**/*.ts', 'src/**/*.vue', '../common/**/*.ts'],
            exclude: ['../common/tests/**', '../common/vitest.config.ts'],
            afterDiagnostic: (diagnostics) => {
                if (diagnostics.length > 0) {
                    throw new Error('The type declarations have errors.')
                }
            },
        }),
    ],
    build: {
        lib: {
            // The headless entry leaves out the styled components, which the main entry adds
            entry: { 'inertiaui-modal': resolve(__dirname, 'src/inertiauiModal.ts'), headless: resolve(__dirname, 'src/headless.ts') },
            fileName: (_format, entryName) => `${entryName}.js`,
            // Inertia 3 ships as ES modules only, so a CommonJS or UMD build couldn't load it
            formats: ['es'],
        },
        sourcemap: true,
        minify: false,
        rollupOptions: {
            output: {
                // The code both entries share, under a name that stays the same from build to build
                chunkFileNames: 'runtime.js',
            },
            external: ['@inertiajs/core', '@inertiajs/vue3', '@inertiaui/vanilla', 'tailwind-merge', 'vue'],
        },
    },
})
