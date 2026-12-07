import { back, get, modal, post, render, required, validate } from '../server/inertia.js'

// Dialogs and closing: confirm and alert, a long form with a header and footer, unsaved changes, and local modals.

get('/dialogs', () => render('Dialogs/Index'))

get('/profile', () => render('Dialogs/Profile'))

get('/profile/edit', () => modal('Dialogs/EditProfile').baseRoute('/profile'))

const notes = [{ id: 1, body: 'Ship the new modals.' }]

get('/notes', () => render('Dialogs/Notes', { notes }))

get('/notes/create', () => modal('Dialogs/CreateNote').baseRoute('/notes'))

post('/notes', ({ input }) => {
    const failed = validate(input, { body: required })

    if (failed) {
        return failed
    }

    notes.push({ id: notes.length + 1, body: input.body })

    return back().closeModal()
})

get('/local', () => render('Dialogs/Local'))
