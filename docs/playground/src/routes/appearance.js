import { get, modal, render } from '../server/inertia.js'

// How modals look: stack styles, positions, widths, theme tokens, and part classes.

get('/stack', () => render('Appearance/Stack'))

get('/stack/:level', ({ params, query }) =>
    modal('Appearance/StackLevel', { level: Number(params.level), stack: query.stack ?? 'cascade', slideover: query.type === 'slideover' }).baseRoute('/stack'),
)

get('/positions', () => render('Appearance/Positions'))

get('/positions/panel', ({ query }) => modal('Appearance/Panel', { label: query.label ?? '' }).baseRoute('/positions'))

get('/sizes', () => render('Appearance/Sizes'))

get('/sizes/panel', ({ query }) => modal('Appearance/Panel', { label: `max-width="${query.size}"` }).baseRoute('/sizes'))

get('/theme', () => render('Appearance/Theme'))

get('/theme/panel', () => modal('Appearance/ThemePanel').baseRoute('/theme'))

get('/parts', () => render('Appearance/Parts'))

get('/parts/panel', () => modal('Appearance/PartsPanel').baseRoute('/parts'))
