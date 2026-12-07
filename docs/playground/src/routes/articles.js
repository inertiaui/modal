import { get, modal, render } from '../server/inertia.js'

// The article example of the demo videos on a phone: a share sheet and a comments slideover, which swipe away.

const article = {
    id: 1,
    title: 'How we cut our onboarding in half',
    author: 'Mia Rodriguez',
    readingTime: '4 min read',
    body: [
        'Last spring, new teams took eleven steps to send their first invoice. Most of them gave up somewhere around step six, right after we asked for their tax details.',
        'So we moved every question that could wait to the moment it mattered. Tax details now show up when you send your first invoice abroad, and your logo when you first preview a PDF.',
        'The new flow has five steps, and the median team finishes it in under four minutes. Twice as many teams send an invoice on their first day.',
        'We also stopped sending people to separate pages for small edits. Changing a client or adding a line item opens right where you are, so you never lose your place.',
    ],
}

const comments = [
    { id: 1, name: 'Liam Carter', time: '2h', body: 'Moving the tax details to the first invoice abroad is such a good call.' },
    { id: 2, name: 'Noah Bennett', time: '1h', body: 'Four minutes! Did the support tickets about onboarding drop as well?' },
    { id: 3, name: 'Mia Rodriguez', time: '45m', body: 'They did, by about a third. We will share the numbers in a follow-up.' },
    { id: 4, name: 'Ava Thompson', time: '12m', body: 'Love this. Editing in place makes the whole app feel faster.' },
]

get('/articles/1', () => render('Articles/Show', { article, comments: comments.length }))

get('/articles/1/share', () => modal('Articles/Share', { article }).baseRoute('/articles/1'))

get('/articles/1/comments', () => modal('Articles/Comments', { comments }).baseRoute('/articles/1'))
