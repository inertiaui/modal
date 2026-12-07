import { back, get, modal, post, put, render, required, validate } from '../server/inertia.js'

// The people example of the hero video: a modal, a nested modal on top of it, and a slideover.

const members = [
    { id: 1, name: 'Ava Thompson', email: 'ava@example.com', role: 'Owner' },
    { id: 2, name: 'Liam Carter', email: 'liam@example.com', role: 'Admin' },
    { id: 3, name: 'Mia Rodriguez', email: 'mia@example.com', role: 'Editor' },
    { id: 4, name: 'Noah Bennett', email: 'noah@example.com', role: 'Viewer' },
]

const roles = [
    { name: 'Admin', description: 'Manages members, billing, and settings.' },
    { name: 'Editor', description: 'Creates and edits content, without settings.' },
    { name: 'Viewer', description: 'Reads everything, and changes nothing.' },
]

const findMember = (id) => members.find((member) => member.id === Number(id))

get('/people', () => render('People/Index', { members }))

get('/people/invite', () => modal('People/Invite', { roles }).baseRoute('/people'))

// Sends no email, so the team looks the same once the slideover closes.
post('/people/invite', ({ input }) => validate(input, { email: required }) ?? back().closeModal())

get('/people/:member/edit', ({ params }) => modal('People/Edit', { member: findMember(params.member) }).baseRoute('/people'))

put('/people/:member', ({ params, input }) => {
    const failed = validate(input, { name: required, email: required })

    if (failed) {
        return failed
    }

    Object.assign(findMember(params.member), { name: input.name, email: input.email })

    return back().closeModal()
})

get('/people/:member/role', ({ params }) => modal('People/Role', { member: findMember(params.member), roles }).baseRoute('/people'))

put('/people/:member/role', ({ params, input }) => {
    findMember(params.member).role = input.role

    return back().closeModal()
})
