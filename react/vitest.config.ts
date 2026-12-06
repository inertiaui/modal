import babel from '@rolldown/plugin-babel'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
    plugins: [react()],
    test: {
        root: __dirname,
        environment: 'happy-dom',
        include: ['tests/**/*.test.{ts,tsx}'],
        setupFiles: ['tests/setup.ts'],
        projects: [
            { extends: true, test: { name: 'react' } },
            // The React starter kits compile apps, and the package with them, with the React Compiler
            {
                extends: true,
                plugins: [babel({ presets: [reactCompilerPreset()] })],
                test: { name: 'react-compiler', env: { REACT_COMPILER: 'true' } },
            },
        ],
    },
})
