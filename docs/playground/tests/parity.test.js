import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { beforeAll, describe, expect, it } from 'vitest'

import { back, client, defer, get, modal, paginate, put, render, required, scroll, setLatency, validate } from '../src/server/inertia.js'

// The scenarios of demo-app/tests/Fixtures/playground-parity.json, with the pages Laravel answers
// them with in demo-app/tests/Feature/PlaygroundParityTest.php. The stand-in for Laravel must
// answer them with the same pages, so the live examples behave like a real application.
const scenarios = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../../demo-app/tests/Fixtures/playground-parity.json'), 'utf8'))

const pageKeys = ['component', 'url', 'props', 'flash', 'deferredProps', 'mergeProps', 'prependProps', 'scrollProps']

const contacts = [
    { id: 1, name: 'Ava Thompson', company: 'Acme Inc.' },
    { id: 2, name: 'Liam Carter', company: 'Globex' },
]

const events = Array.from({ length: 5 }, (_, index) => ({ id: index + 1 }))

// The routes of the PHP test, written for the stand-in.
beforeAll(() => {
    setLatency(0)

    get('/parity/contacts', () => render('Parity/Contacts', { contacts }))

    get('/parity/contacts/:contact', ({ params }) => modal('Parity/ShowContact', { contact: contacts[params.contact - 1] }).baseRoute('/parity/contacts'))

    put('/parity/contacts/:contact', ({ input }) => {
        const failed = validate(input, { name: required })

        if (failed) {
            return failed
        }

        return input.with_result ? back().closeModal({ result: { saved: true } }) : back().closeModal()
    })

    get('/parity/invoices/:invoice', ({ params }) =>
        modal('Parity/Invoice', {
            invoice: { number: `INV-${params.invoice}` },
            lines: defer(() => [{ description: 'Design review' }]),
        }).baseRoute('/parity/invoices'),
    )

    get('/parity/activity/log', ({ query }) =>
        modal('Parity/ActivityLog', { events: scroll(() => paginate(events, query.page, 2)) }).baseRoute('/parity/activity'),
    )
})

/**
 * The parts of the page that the frontend reads, shaped like the page of the PHP test:
 * its keys sorted, without empty values, and with only the items of each scroll prop.
 */
function pageOf(page) {
    for (const prop of Object.keys(page.scrollProps ?? {})) {
        page.props[prop] = { data: page.props[prop].data }
    }

    return normalize(Object.fromEntries(pageKeys.filter((key) => !isEmpty(page[key])).map((key) => [key, page[key]])))
}

function isEmpty(value) {
    return value === undefined || (typeof value === 'object' && value !== null && Object.keys(value).length === 0)
}

// PHP decodes an empty object to an empty array, which the fixture holds as []
function normalize(value) {
    if (Array.isArray(value)) {
        return value.map(normalize)
    }

    if (value === null || typeof value !== 'object') {
        return value
    }

    const keys = Object.keys(value).sort()

    return keys.length === 0 ? [] : Object.fromEntries(keys.map((key) => [key, normalize(value[key])]))
}

describe('the playground server', () => {
    it.each(scenarios.map((scenario) => [scenario.name, scenario]))('answers %s like Laravel', async (_, { request, page }) => {
        const response = await client.request({
            method: request.method.toLowerCase(),
            url: request.url,
            headers: request.headers ?? {},
            data: request.data,
        })

        expect(pageOf(JSON.parse(response.data))).toEqual(page)
    })
})
