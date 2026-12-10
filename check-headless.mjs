// The headless entry of each adapter leaves out the styled components, so an
// app that renders its own UI doesn't bundle their markup or tailwind-merge.
// Run it once both adapters are built. It reads the entry and the chunks it
// imports, and compares its exports with the ones of the main entry.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// The package's own module, the classes of the alert dialog, and the Tailwind utilities of the theme tokens, such as bg-iui-modal-surface
const forbidden = [/tailwind-merge/, /im-alert-dialog/, /[a-z]-iui-modal/]
const styled = ['Modal', 'ModalDescription', 'ModalFooter', 'ModalHeader', 'ModalTitle']
const problems = []

const exportsOf = (code) => (code.match(/^export \{ (.+) \};$/m)?.[1].split(', ') ?? []).map((name) => name.split(' as ').at(-1))

for (const adapter of ['vue', 'react']) {
    const dist = join(import.meta.dirname, adapter, 'dist')
    const files = ['headless.js']

    for (const file of files) {
        const code = readFileSync(join(dist, file), 'utf8')

        for (const [, chunk] of code.matchAll(/^import (?:.* from )?"\.\/(.+)";$/gm)) {
            if (!files.includes(chunk)) {
                files.push(chunk)
            }
        }

        forbidden.filter((pattern) => pattern.test(code)).forEach((pattern) => problems.push(`${adapter}/dist/${file} matches ${pattern}.`))
    }

    const headless = exportsOf(readFileSync(join(dist, 'headless.js'), 'utf8'))
    const missing = exportsOf(readFileSync(join(dist, 'inertiaui-modal.js'), 'utf8')).filter((name) => !headless.includes(name) && !styled.includes(name))

    if (missing.length > 0) {
        problems.push(`${adapter}/dist/headless.js doesn't export ${missing.join(', ')}.`)
    }
}

if (problems.length > 0) {
    console.error(problems.join('\n'))
    console.error('\nThe headless entry exports everything the main entry does, except the styled components, and none of their markup.')
    process.exit(1)
}
