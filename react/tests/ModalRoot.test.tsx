import { App, resetLayoutProps, setLayoutProps, usePage } from '@inertiajs/react'
import { act, render, screen } from '@testing-library/react'
import { StrictMode, createContext, useContext, type ReactNode } from 'react'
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

const app = (initialPage = page('Users', '/users', { title: 'All users' }), initialComponent: unknown = Users) => (
    <App
        initialPage={initialPage as never}
        initialComponent={initialComponent as never}
        resolveComponent={(name: string) => ({ Users, WithOwnLayout })[name] as never}
        defaultLayout={() => DefaultLayout}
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

    it('passes the props of a layout callback to the layout', () => {
        function TitledLayout({ title, children }: { title: string; children?: ReactNode }) {
            return (
                <main data-testid="layout">
                    <h2>{title}</h2>
                    {children}
                </main>
            )
        }

        function Profile() {
            return <p>Ann</p>
        }

        Profile.layout = (props: { name: string }) => [TitledLayout, { title: `Profile: ${props.name}` }]

        render(withModal(app(page('Profile', '/profile', { name: 'Ann' }), Profile)))

        expect(screen.getByTestId('layout').textContent).toBe('Profile: AnnAnn')
    })

    it.each(['page', 'default', 'named'])('passes dynamic props to a %s layout (#305)', async (layout) => {
        onTestFinished(resetLayoutProps)

        function TitledLayout({ title = 'Static title', children }: { title?: string; children?: ReactNode }) {
            return (
                <main>
                    <h2>{title}</h2>
                    {children}
                </main>
            )
        }

        function Profile() {
            if (layout === 'named') {
                setLayoutProps('content', { title: 'Profile: Ann' })
            } else {
                setLayoutProps({ title: 'Profile: Ann' })
            }

            return <p>Ann</p>
        }

        Profile.layout = layout === 'default' ? undefined : layout === 'named' ? { content: TitledLayout } : TitledLayout

        render(withModal(<App initialPage={page('Profile', '/profile') as never} initialComponent={Profile} defaultLayout={() => TitledLayout} />))

        expect(await screen.findByRole('heading', { name: 'Profile: Ann' })).toBeDefined()
        expect(screen.getByText('Ann')).toBeDefined()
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
