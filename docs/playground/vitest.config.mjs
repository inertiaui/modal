import { defineConfig } from 'vitest/config'

export default defineConfig({
    test: {
        root: import.meta.dirname,
        environment: 'happy-dom',
        environmentOptions: { happyDOM: { url: 'http://localhost/' } },
        include: ['tests/**/*.test.js'],
    },
})
