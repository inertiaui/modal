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
            // The headless entry leaves out the styled components, which the main entry adds
            entry: { 'inertiaui-modal': resolve(__dirname, 'src/inertiauiModal.ts'), headless: resolve(__dirname, 'src/headless.tsx') },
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
