import { back, defer, get, modal, paginate, put, render, required, scroll, sleep, validate } from '../server/inertia.js'

// Modals with their own URL, prefetching and instant modals, deferred props, and infinite scroll.

const contacts = [
    { id: 1, name: 'Ava Thompson', company: 'Acme Inc.', email: 'ava@example.com' },
    { id: 2, name: 'Liam Carter', company: 'Globex', email: 'liam@example.com' },
    { id: 3, name: 'Mia Rodriguez', company: 'Initech', email: 'mia@example.com' },
]

const findContact = (id) => contacts.find((contact) => contact.id === Number(id))

get('/contacts', async () => {
    // A slower page, so a reload of a modal URL shows the skeleton beneath the modal for a moment
    await sleep(700)

    return render('Data/Contacts', { contacts })
})

get('/contacts/:contact', ({ params }) => modal('Data/ShowContact', { contact: findContact(params.contact) }).baseRoute('/contacts'))

get('/contacts/:contact/edit', ({ params }) => modal('Data/EditContact', { contact: findContact(params.contact) }).baseRoute('/contacts'))

put('/contacts/:contact', ({ params, input }) => {
    const failed = validate(input, { name: required })

    if (failed) {
        return failed
    }

    Object.assign(findContact(params.contact), { name: input.name, company: input.company })

    return back().closeModal()
})

get('/products', () => render('Data/Products'))

get('/products/:product', async ({ params }) => {
    // A slow server, so the difference between the links shows
    await sleep(1000)

    return modal('Data/Product', { product: { id: Number(params.product), name: ['Desk Lamp', 'Notebook', 'Backpack'][params.product - 1] } }).baseRoute(
        '/products',
    )
})

get('/invoices', () => render('Data/Invoices'))

get('/invoices/:invoice', ({ params }) =>
    modal('Data/Invoice', {
        invoice: { number: `INV-${params.invoice.padStart(4, '0')}`, total: '$1,240.00' },
        lines: defer(async () => {
            await sleep(1200)

            return [
                { description: 'Design review', amount: '$480.00' },
                { description: 'Implementation', amount: '$640.00' },
                { description: 'Hosting', amount: '$120.00' },
            ]
        }),
    }).baseRoute('/invoices'),
)

const events = Array.from({ length: 60 }, (_, index) => ({
    id: 60 - index,
    description: ['Deployed to production', 'Merged a pull request', 'Opened an issue', 'Released a new version'][index % 4],
    time: `${index + 1} hours ago`,
}))

get('/activity', () => render('Data/Activity'))

get('/activity/log', ({ query }) =>
    modal('Data/ActivityLog', {
        events: scroll(async () => {
            await sleep(400)

            return paginate(events, query.page, 15)
        }),
    }).baseRoute('/activity'),
)
