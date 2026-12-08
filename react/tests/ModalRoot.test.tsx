import { App, router as inertiaRouter, resetLayoutProps, setLayoutProps, usePage } from '@inertiajs/react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode, createContext, useContext, useState, type ReactNode } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, onTestFinished } from 'vitest'

import { Modal as ModalInstance, putConfig, stack } from '../../common'
import Modal from '../src/Modal'
import { ModalRoot, withModal } from '../src/ModalRoot'
import DefaultSkeleton from '../src/Skeleton'
import { modalPage, page } from './setup'

const Theme = createContext('light')

function Layout({ children }: { children?: ReactNode }) {
    return <main data-testid="layout">{children}</main>
}

function DefaultLayout({ children }: { children?: ReactNode }) {
    return <div data-testid="default-layout">{children}</div>
}

function Users({ title }: { title: string }) {
    return <h1>{title}</h1>
}

function WithOwnLayout() {
    return <p>Own layout</p>
}

WithOwnLayout.layout = Layout

/**
 * A page modal that reads the main page and a context from around the app.
 */
function EditUser({ name }: { name: string }) {
    return (
        <p data-testid="modal">
            {name} on {usePage().component} in {useContext(Theme)}
        </p>
    )
}

function Skeleton() {
    return <p>Loading the page beneath</p>
}

// Inertia's router keeps the resolver of the first App it sees, so every App of this file resolves pages from here
const pages: Record<string, unknown> = { Users, WithOwnLayout }

const app = (initialPage = page('Users', '/users', { title: 'All users' }), initialComponent: unknown = Users, defaultLayout: unknown = DefaultLayout) => (
    <App
        initialPage={initialPage as never}
        initialComponent={initialComponent as never}
        resolveComponent={(name: string) => pages[name] as never}
        defaultLayout={() => defaultLayout as never}
    />
)

describe('ModalRoot', () => {
    it.runIf(process.env.REACT_COMPILER)('runs on components the React Compiler compiled', () => {
        expect(String(DefaultSkeleton)).toContain('react.memo_cache_sentinel')
    })

    it('renders the page with the default layout, and the page modals inside the app', () => {
        render(<Theme value="dark">{withModal(app())}</Theme>)

        act(() => {
            stack.add(new ModalInstance({ page: modalPage('EditUser', '/users/1/edit', { name: 'Ann' }), component: EditUser }))
        })

        expect(screen.getByTestId('default-layout').textContent).toBe('All users')
        expect(screen.getByTestId('modal').textContent).toBe('Ann on Users in dark')
    })

    it("renders a page's own layout instead of the default one", () => {
        render(withModal(app(page('WithOwnLayout', '/own'), WithOwnLayout)))

        expect(screen.getByTestId('layout').textContent).toBe('Own layout')
        expect(screen.queryByTestId('default-layout')).toBeNull()
    })

    it('renders every kind of layout the way Inertia renders it without modals (#305)', async () => {
        onTestFinished(resetLayoutProps)

        function Outer({ title = 'Outer', children }: { title?: string; children?: ReactNode }) {
            return (
                <section>
                    {title} [{children}]
                </section>
            )
        }

        function Inner({ title = 'Inner', children }: { title?: string; children?: ReactNode }) {
            return (
                <article>
                    {title} [{children}]
                </article>
            )
        }

        const dynamic = () => setLayoutProps({ title: 'Dynamic' })

        const cases: Array<[string, unknown, unknown, (() => void)?]> = [
            ['no layouts', undefined, undefined],
            ['a default layout', undefined, Outer],
            ['nested default layouts', undefined, [Outer, Inner]],
            ['a default layout with static props', undefined, [Outer, { title: 'Static' }]],
            ['named default layouts', undefined, { app: Outer, content: [Inner, { title: 'Static' }] }],
            ['a layout component', Inner, Outer],
            ['a render function', (page: ReactNode) => <Inner>{page}</Inner>, Outer],
            ['nested layouts', [Outer, Inner], undefined],
            [
                'nested layouts with static props',
                [
                    [Outer, { title: 'First' }],
                    [Inner, { title: 'Second' }],
                ],
                undefined,
            ],
            ['a layout object', { component: Inner, props: { title: 'Object' } }, Outer],
            ['named layouts', { app: Outer, content: [Inner, { title: 'Static' }] }, undefined],
            ['static props for the default layouts', { title: 'Static' }, [Outer, Inner]],
            ['callback props for the default layouts', (props: { name: string }) => ({ title: props.name }), [Outer, Inner]],
            ['a layout callback', (props: { name: string }) => [Inner, { title: props.name }], Outer],
            ['a layout callback with named layouts', (props: { name: string }) => ({ app: Outer, content: [Inner, { title: props.name }] }), undefined],
            ['a layout callback with components only', () => ({ app: Outer, content: Inner }), Outer],
            ['no layout at all', false, Outer],
            ['dynamic props for the default layouts', undefined, [Outer, Inner], dynamic],
            ['dynamic props over static props', [Inner, { title: 'Static' }], Outer, dynamic],
            ['dynamic props over callback props', (props: { name: string }) => ({ title: props.name }), Outer, dynamic],
            ['dynamic props for a named layout', { app: Outer, content: Inner }, undefined, () => setLayoutProps('content', { title: 'Dynamic' })],
            ['dynamic props for a named default layout', undefined, { app: Outer, content: Inner }, () => setLayoutProps('content', { title: 'Dynamic' })],
            ['dynamic props and a render function', (page: ReactNode) => <Inner>{page}</Inner>, Outer, dynamic],
        ]

        for (const [description, layout, defaultLayout, setProps] of cases) {
            const Profile = Object.assign(
                () => {
                    setProps?.()

                    return <>Ann</>
                },
                { layout },
            )
            const profile = () => app(page('Profile', '/profile', { name: 'Ann' }), Profile, defaultLayout)
            const html = async (element: ReactNode) => {
                const { container, unmount } = render(element)
                await act(async () => {})
                const rendered = container.innerHTML

                unmount()
                resetLayoutProps()

                return rendered
            }

            const inertia = await html(profile())

            expect(inertia, description).toContain('Ann')
            expect(await html(withModal(profile())), description).toBe(inertia)
            expect(renderToString(withModal(profile())), description).toBe(renderToString(profile()))
            resetLayoutProps()
        }
    })

    it('keeps the modals mounted while the page beneath them changes, whatever layouts the pages have', async () => {
        function Counter() {
            const [count, setCount] = useState(0)

            return (
                <button data-testid="counter" onClick={() => setCount(count + 1)}>
                    {count}
                </button>
            )
        }

        function WithLayoutElement() {
            return <>Element layout</>
        }

        WithLayoutElement.layout = (child: ReactNode) => <section data-testid="element-layout">{child}</section>

        pages.WithLayoutElement = WithLayoutElement
        render(withModal(app()))
        act(() => void stack.add(new ModalInstance({ page: modalPage('Counter', '/counter'), component: Counter })))
        fireEvent.click(screen.getByTestId('counter'))

        for (const [component, testId, text] of [
            ['WithOwnLayout', 'layout', 'Own layout'],
            ['WithLayoutElement', 'element-layout', 'Element layout'],
            ['Users', 'default-layout', 'Back'],
        ]) {
            act(() => inertiaRouter.push({ component, url: `/${component}`, props: { errors: {}, title: 'Back' } }))

            await waitFor(() => expect(screen.getByTestId(testId).textContent).toBe(text))
            expect(screen.getByTestId('counter').textContent).toBe('1')
        }
    })

    it('renders the skeleton for a modal page that renders as the main page', () => {
        const { unmount } = render(withModal(app(modalPage('EditUser', '/users/1/edit'), EditUser)))

        expect(screen.getByTestId('default-layout').querySelector('.im-skeleton')).not.toBeNull()
        unmount()

        putConfig('skeleton', Skeleton)
        render(withModal(app(modalPage('EditUser', '/users/1/edit'), EditUser)))

        expect(screen.getByText('Loading the page beneath')).toBeDefined()
    })

    it('finds the App inside StrictMode and providers of a custom setup, and takes a skeleton prop', () => {
        render(
            <ModalRoot skeleton={Skeleton}>
                <StrictMode>
                    <Theme value="dark">
                        <span>Before</span>
                        {app(modalPage('EditUser', '/users/1/edit'), EditUser)}
                    </Theme>
                </StrictMode>
            </ModalRoot>,
        )

        expect(screen.getByText('Before')).toBeDefined()
        expect(screen.getByText('Loading the page beneath')).toBeDefined()
    })

    it('wraps a children callback the App already has', () => {
        render(
            withModal(
                <App initialPage={page('Users', '/users', { title: 'Custom' }) as never} initialComponent={Users as never}>
                    {({ Component, props, key }) => (
                        <section data-testid="custom">
                            <Component key={key} {...props} />
                        </section>
                    )}
                </App>,
            ),
        )

        act(() => {
            stack.add(new ModalInstance({ page: modalPage('EditUser', '/users/1/edit', { name: 'Ann' }), component: EditUser }))
        })

        expect(screen.getByTestId('custom').textContent).toBe('Custom')
        expect(screen.getByTestId('modal').textContent).toBe('Ann on Users in light')
    })

    it("throws when it doesn't wrap Inertia's App", () => {
        expect(() => render(<ModalRoot>{<p>No app</p>}</ModalRoot>)).toThrow("didn't find Inertia's App")
    })

    it('renders the skeleton on the server, without the backdrop portal', () => {
        const html = renderToString(withModal(app(modalPage('EditUser', '/users/1/edit'), EditUser)))

        expect(html).toContain('im-skeleton')
        expect(html).not.toContain('im-backdrop')
    })

    it('renders the loading panel of an instant modal with its config, or a loading component from its prop', () => {
        const { unmount } = render(withModal(app()))
        act(() => void stack.add(new ModalInstance({ loading: true, config: { maxWidth: 'sm' } })))

        expect(document.querySelector('.im-modal-content .im-loading')).not.toBeNull()
        expect(document.querySelector('.im-modal-wrapper')!.className).toContain('sm:max-w-iui-modal-sm')
        unmount()
        act(() => stack.reset())

        render(<ModalRoot loading={() => <Modal slideover>Custom loading</Modal>}>{app()}</ModalRoot>)
        act(() => void stack.add(new ModalInstance({ loading: true })))

        expect(document.querySelector('.im-slideover-content')!.textContent).toContain('Custom loading')
    })
})
