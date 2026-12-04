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
            entry: resolve(__dirname, 'src/inertiauiModal.ts'),
            name: 'InertiaUIModal',
            fileName: 'inertiaui-modal',
        },
        sourcemap: true,
        minify: false,
        rollupOptions: {
            external: ['@inertiajs/core', '@inertiajs/vue3', '@inertiaui/vanilla', 'vue'],
            output: {
                globals: {
                    vue: 'Vue',
                    '@inertiajs/core': 'InertiaCore',
                    '@inertiajs/vue3': 'InertiaVue3',
                    '@inertiaui/vanilla': 'InertiaUIVanilla',
                },
            },
        },
    },
})
