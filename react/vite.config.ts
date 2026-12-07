import { resolve } from 'path'

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'

export default defineConfig({
    plugins: [
        react({
            jsxRuntime: 'automatic',
        }),
        dts({
            insertTypesEntry: true,
            rollupTypes: false,
            include: ['src/**/*.ts', 'src/**/*.tsx', '../common/**/*.ts'],
            exclude: ['../common/tests/**', '../common/vitest.config.ts'],
        }),
    ],
    define: {
        'process.env.NODE_ENV': '"production"',
    },
    build: {
        lib: {
            entry: resolve(__dirname, 'src/inertiauiModal.ts'),
            fileName: 'inertiaui-modal',
            // Inertia 3 ships as ES modules only, so a CommonJS or UMD build couldn't load it
            formats: ['es'],
        },
        sourcemap: true,
        minify: false,
        rollupOptions: {
            external: [
                '@inertiajs/core',
                '@inertiajs/react',
                '@inertiaui/vanilla',
                'tailwind-merge',
                'react',
                'react-dom',
                'react/jsx-runtime',
                'react/jsx-dev-runtime',
            ],
        },
    },
})
