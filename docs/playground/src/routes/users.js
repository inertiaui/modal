import { back, get, modal, post, put, render, required, validate } from '../server/inertia.js'

// The users example of the introduction, like a routes file and its controllers.

const users = [
    { id: 1, name: 'Taylor Otwell', email: 'taylor@example.com', role: 'Owner' },
    { id: 2, name: 'Jess Archer', email: 'jess@example.com', role: 'Admin' },
    { id: 3, name: 'Joe Tannenbaum', email: 'joe@example.com', role: 'Editor' },
    { id: 4, name: 'Nuno Maduro', email: 'nuno@example.com', role: 'Viewer' },
]

const findUser = (id) => users.find((user) => user.id === Number(id))

get('/', () => render('Users/Index', { users }))
get('/users', () => render('Users/Index', { users }))

get('/users/create', () => modal('Users/Create').baseRoute('/users'))

post('/users', ({ input }) => {
    const failed = validate(input, { name: required, email: required })

    if (failed) {
        return failed
    }

    users.push({ id: Math.max(...users.map((user) => user.id)) + 1, name: input.name, email: input.email, role: 'Viewer' })

    return back().closeModal()
})

get('/users/:user/edit', ({ params }) => modal('Users/Edit', { user: findUser(params.user) }).baseRoute('/users'))

put('/users/:user', ({ params, input }) => {
    const failed = validate(input, { name: required, email: required })

    if (failed) {
        return failed
    }

    Object.assign(findUser(params.user), { name: input.name, email: input.email })

    return back().closeModal()
})
