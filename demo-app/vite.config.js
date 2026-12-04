import fs from 'fs'

import inertia from '@inertiajs/vite'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import vue from '@vitejs/plugin-vue'
import dotenv from 'dotenv'
import laravel from 'laravel-vite-plugin'
import { defineConfig } from 'vite'
const env = dotenv.parse(fs.readFileSync('.env'))
const reactStack = env.APP_STACK !== 'vue'
const packagesAreInstalled = fs.existsSync('node_modules/@inertiaui/modal-react') && fs.existsSync('node_modules/@inertiaui/modal-vue')

export default defineConfig({
    build: {
        minify: false,
    },

    resolve: {
        dedupe: ['@inertiajs/react', '@inertiajs/vue3', 'vue', 'react', 'react-dom'],
        alias: {
            '@inertiaui/modal-react': '/../react',
            '@inertiaui/modal-vue': '/../vue',
        },
    },

    plugins: [
        laravel({
            input: reactStack ? 'resources/js/app.jsx' : 'resources/js/app.js',
            refresh: true,
        }),
        inertia(),
        // Like the Laravel React starter kit, with the React Compiler, which also compiles the package
        reactStack && babel({ presets: [reactCompilerPreset()] }),
        reactStack
            ? react()
            : vue({
                  template: {
                      transformAssetUrls: {
                          base: null,
                          includeAbsolute: false,
                      },
                  },
              }),
        tailwindcss(),
    ],
})
