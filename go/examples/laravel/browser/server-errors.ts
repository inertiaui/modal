import { existsSync, readdirSync, readFileSync } from 'node:fs'

// The error that the #285 scenario throws on purpose, so the frontend shows its error dialog.
const expected = 'The modal failed to load.'

// The example app writes its warnings and errors to storage/logs, such as a redirect that couldn't
// close a modal. A page can look right while the server logged one.
export default function serverErrors() {
    const logs = new URL('../storage/logs/', import.meta.url)
    const logged = existsSync(logs) ? readdirSync(logs).map((file) => readFileSync(new URL(file, logs), 'utf8')) : []
    const unexpected = logged
        .join('')
        .split('\n')
        .filter((line) => line.trim() && !line.includes(expected))

    if (unexpected.length) {
        throw new Error(`The example app logged warnings or errors:\n${unexpected.join('\n')}`)
    }
}
