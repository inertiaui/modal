import { back, get, modal, post, put, render, required, validate } from '../server/inertia.js'

// Nested modals: a member's modal opens a role modal on top, which returns the new role.

const roles = [
    { id: 1, name: 'Owner' },
    { id: 2, name: 'Admin' },
    { id: 3, name: 'Editor' },
]

const members = [
    { id: 1, name: 'Ava Thompson', role_id: 1 },
    { id: 2, name: 'Liam Carter', role_id: 2 },
    { id: 3, name: 'Mia Rodriguez', role_id: 3 },
]

const findMember = (id) => members.find((member) => member.id === Number(id))

get('/team', () =>
    render('Team/Index', {
        members: members.map((member) => ({ ...member, role: roles.find((role) => role.id === member.role_id).name })),
    }),
)

get('/team/:member/edit', ({ params }) => modal('Team/EditMember', { member: findMember(params.member), roles }).baseRoute('/team'))

put('/team/:member', ({ params, input }) => {
    const failed = validate(input, { name: required })

    if (failed) {
        return failed
    }

    Object.assign(findMember(params.member), { name: input.name, role_id: Number(input.role_id) })

    return back().closeModal()
})

get('/roles/create', () => modal('Team/CreateRole').baseRoute('/team'))

post('/roles', ({ input }) => {
    const failed = validate(input, { name: required })

    if (failed) {
        return failed
    }

    const role = { id: roles.length + 1, name: input.name }
    roles.push(role)

    return back().closeModal({ result: role })
})
