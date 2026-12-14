import { act, render, screen } from '@testing-library/react'
import { createRef, useEffect, useLayoutEffect, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { putConfig, stack, visitModal, type Modal as ModalInstance } from '../../common'
import { useModal, useModalStack } from '../src/context'
import HeadlessModal from '../src/HeadlessModal'
import Modal from '../src/Modal'
import { ModalDescription, ModalTitle } from '../src/ModalParts'
import type { HeadlessModalRenderProps, ModalRef } from '../src/types'
import { open, renderApp } from './app'
import { components, modalPage, page, respondWith, router } from './setup'

function CloseFromHook() {
    const { close, index, props } = useModal()!

    return (
        <button type="button" onClick={close}>
            Close {String(props.title)} at {index}
        </button>
    )
}

describe('HeadlessModal', () => {
    it('gives its render function the state, config, methods, and props of the modal', async () => {
        let received: HeadlessModalRenderProps | null = null

        components.Headless = () => (
            <HeadlessModal maxWidth="xl">
                {(props) => {
                    received = props

                    return <p>{String(props.title)}</p>
                }}
            </HeadlessModal>
        )

        renderApp()
        // A page prop named like a render prop stays under props, as the render prop wins
        respondWith(modalPage('Headless', '/headless', { title: 'Hello', id: 42 }))
        const modal = await open('/headless')

        expect(screen.getByText('Hello')).toBeDefined()
        expect(received).toMatchObject({
            id: modal.id,
            index: 0,
            isOpen: true,
            onTopOfStack: true,
            shouldRender: true,
            title: 'Hello',
            props: { title: 'Hello', id: 42 },
            config: { slideover: false, maxWidth: 'xl', closeButton: true, blocking: true, position: 'center' },
        })
        expect(received!.modalContext.id).toBe(modal.id)
        expect(received!.modalContext.config).toEqual(received!.config)

        // Without a transition of its own, a headless modal enters once its UI calls afterEnter, and leaves once it calls afterLeave
        expect(modal.entered).toBe(false)
        await act(async () => received!.afterEnter())
        expect(modal.entered).toBe(true)

        await act(async () => void received!.close())
        expect(modal.state).toBe('closing')

        await act(async () => received!.afterLeave())
        expect(stack.modals).toEqual([])
    })

    it('gives its render function the ids of the title and description, which ModalTitle and ModalDescription render with', async () => {
        components.HeadlessTitled = () => (
            <HeadlessModal>
                {({ titleId, descriptionId }) => (
                    <div role="dialog" aria-labelledby={titleId} aria-describedby={descriptionId}>
                        <ModalTitle>Invite member</ModalTitle>
                        <ModalDescription>They get an email.</ModalDescription>
                    </div>
                )}
            </HeadlessModal>
        )

        renderApp()
        respondWith(modalPage('HeadlessTitled', '/headless-titled'))
        const modal = await open('/headless-titled')
        const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!

        expect(dialog.getAttribute('aria-labelledby')).toBe(`${modal.id}-title`)
        expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)!.outerHTML).toBe(
            `<h2 id="${modal.id}-title" class="im-modal-title text-lg leading-none font-semibold">Invite member</h2>`,
        )
        expect(document.getElementById(dialog.getAttribute('aria-describedby')!)!.textContent).toBe('They get an email.')
    })

    it('renders local modals with their props, and useModal() inside them (#203)', async () => {
        const ref = createRef<ModalRef>()

        render(
            <Modal name="confirm" ref={ref}>
                {({ title }) => (
                    <>
                        <p>{String(title)}</p>
                        <CloseFromHook />
                    </>
                )}
            </Modal>,
        )

        await act(async () => void (await visitModal('#confirm', { props: { title: 'Sure?' } })))

        expect(screen.getByText('Sure?')).toBeDefined()
        expect(ref.current!.isOpen).toBe(true)
        expect(ref.current!.config).toMatchObject({ maxWidth: 'lg' })
        expect(ref.current!.modalContext!.config).toMatchObject({ maxWidth: 'lg' })

        await act(async () => screen.getByText('Close Sure? at 0').click())

        expect(stack.modals).toEqual([])
        expect(screen.queryByText('Sure?')).toBeNull()
    })

    it('resolves the config of useModal() with the props of the Modal, also in the page component around it', async () => {
        function Width() {
            const { config } = useModal()!

            return <p>Child sees {config.maxWidth}</p>
        }

        components.Settings = function Settings() {
            const modal = useModal()!
            const [wide, setWide] = useState(false)

            return (
                <Modal slideover maxWidth={wide ? '2xl' : 'md'}>
                    <p>
                        Page sees {modal.config.slideover ? 'a slideover' : 'a modal'} of {modal.config.maxWidth}
                    </p>
                    <Width />
                    <button type="button" onClick={() => setWide(true)}>
                        Wider
                    </button>
                </Modal>
            )
        }

        renderApp()
        respondWith(modalPage('Settings', '/settings'))
        await open('/settings')

        expect(screen.getByText('Page sees a slideover of md')).toBeDefined()
        expect(screen.getByText('Child sees md')).toBeDefined()

        await act(async () => screen.getByText('Wider').click())

        expect(screen.getByText('Page sees a slideover of 2xl')).toBeDefined()
        expect(screen.getByText('Child sees 2xl')).toBeDefined()
    })

    it("refuses to open a local modal that isn't rendered", async () => {
        const { unmount } = render(<Modal name="confirm">Sure?</Modal>)
        unmount()

        await expect(visitModal('#confirm')).rejects.toThrow('has not been registered')
    })

    it('closes a local modal whose component is gone, such as after leaving the page', async () => {
        const { unmount } = render(<Modal name="confirm">Sure?</Modal>)
        const modal = await act(() => visitModal('#confirm'))

        unmount()
        await act(async () => {})

        expect(modal.state).toBe('closed')
        expect(stack.modals).toEqual([])
    })

    it('listens to events with on props, and calls the lifecycle callbacks', async () => {
        const events: string[] = []
        const log = (event: string) => () => events.push(event)

        components.Parent = () => (
            <Modal
                onUserSaved={(name: string) => events.push(`saved ${name}`)}
                onSuccess={log('success')}
                onBlur={log('blur')}
                onFocus={log('focus')}
                onClose={log('close')}
                onAfterEnter={log('after-enter')}
                onAfterLeave={log('after-leave')}
            >
                Parent
            </Modal>
        )
        components.Child = () => <Modal>{({ getParentModal }) => <button onClick={() => getParentModal()!.emit('userSaved', 'Ann')}>Save</button>}</Modal>

        renderApp()
        respondWith(modalPage('Parent', '/parent'))
        respondWith(modalPage('Child', '/child'))
        const parent = await open('/parent')
        const child = await open('/child')

        await act(async () => screen.getByText('Save').click())
        await act(async () => void child.close())
        await act(async () => void parent.close())

        expect(events).toEqual(['success', 'after-enter', 'blur', 'saved Ann', 'focus', 'close', 'after-leave'])
    })

    it('renders the props of a reload in components that use useModal(), and in children that get the modal', async () => {
        function RoleList({ modal }: { modal: ModalInstance }) {
            return <p>Roles: {(modal.props.roles as string[]).join(', ')}</p>
        }

        function Roles() {
            const modal = useModal()!

            return (
                <Modal>
                    <p>Count: {(modal.props.roles as string[]).length}</p>
                    <RoleList modal={modal} />
                </Modal>
            )
        }

        components.Roles = Roles

        renderApp()
        respondWith(modalPage('Roles', '/users/1/roles', { roles: ['admin'] }))
        const modal = await open('/users/1/roles')

        expect(screen.getByText('Count: 1')).toBeDefined()

        respondWith({ ...page('Roles', '/users/1/roles', { roles: ['editor'] }), mergeProps: ['roles'] })
        await act(() => modal.reload({ only: ['roles'] }))

        expect(screen.getByText('Count: 2')).toBeDefined()
        expect(screen.getByText('Roles: admin, editor')).toBeDefined()
    })

    it('gives the URL of the page beneath the modals with the stack, and null while the stack is empty', async () => {
        const rendered: Array<[number, string | null]> = []

        function Beneath() {
            const { stack: modals, baseUrl } = useModalStack()
            rendered.push([modals.length, baseUrl])

            return null
        }

        render(
            <>
                <Beneath />
                <Modal name="first">First</Modal>
            </>,
        )
        expect(rendered.at(-1)).toEqual([0, null])

        // The engine remembers the base URL before the first modal opens
        act(() => void (stack.baseUrl = '/users'))
        expect(rendered.at(-1)).toEqual([0, null])

        const modal = await open('#first')
        expect(rendered.at(-1)).toEqual([1, '/users'])

        // A redirect back with another query string, while the modal stays open
        act(() => void (stack.baseUrl = '/users?page=2'))
        expect(rendered.at(-1)).toEqual([1, '/users?page=2'])

        await act(async () => void (await modal.close()))
        expect(rendered.at(-1)).toEqual([0, null])
    })

    it('lets the stack be used anywhere, without a provider', async () => {
        const spy = vi.fn()

        function Count() {
            const { stack: modals, closeAll } = useModalStack()
            spy(modals.length)

            return (
                <button type="button" onClick={() => closeAll()}>
                    Close all
                </button>
            )
        }

        render(
            <>
                <Count />
                <Modal name="first">First</Modal>
            </>,
        )

        await act(() => visitModal('#first'))
        await act(() => visitModal('#first'))
        expect(spy).toHaveBeenLastCalledWith(2)
        expect(screen.getAllByText('First')).toHaveLength(2)

        await act(async () => screen.getByText('Close all').click())
        expect(spy).toHaveBeenLastCalledWith(0)
    })

    it('gives its render function the loading state of an instant modal, from a loading component of the config', async () => {
        const states: boolean[] = []

        putConfig('loading', () => <HeadlessModal>{({ loading }) => (states.push(loading), (<p>Loading headless</p>))}</HeadlessModal>)
        components.Headless = () => <HeadlessModal>{({ loading }) => (states.push(loading), (<p>Loaded headless</p>))}</HeadlessModal>

        renderApp()
        respondWith(modalPage('Headless', '/headless'))
        await open('/headless', { instant: true })

        expect(screen.getByText('Loaded headless')).toBeDefined()
        expect(states[0]).toBe(true)
        expect(states[states.length - 1]).toBe(false)
    })

    it('keeps the guard of a kept local modal between opens, and removes it once its component unmounts', async () => {
        const confirm = vi.fn(() => false)
        putConfig('confirm', confirm)
        const unloadIsPrevented = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))
        let dirty = false

        function Guarded() {
            const modal = useModal()!

            useEffect(() => modal.guard(() => dirty), [modal.id])

            return <p>Draft</p>
        }

        const { unmount } = render(
            <Modal name="draft" keepMounted>
                <Guarded />
            </Modal>,
        )

        const modal = await open('#draft')
        await act(async () => void (await modal.close('escape')))
        expect(modal.state).toBe('closed')

        await open('#draft')
        dirty = true

        expect(await act(() => modal.close('escape'))).toBe(false)
        expect(confirm).toHaveBeenCalledOnce()
        expect(unloadIsPrevented()).toBe(true)

        unmount()
        await act(async () => await new Promise((resolve) => setTimeout(resolve)))

        expect(modal.isOpen).toBe(false)
        expect(unloadIsPrevented()).toBe(false)
    })

    it('reloads the page beneath with its reloadOnClose prop when a component inside closes the modal as it mounts (#329)', async () => {
        function CloseOnMount() {
            const modal = useModal()!

            useLayoutEffect(() => void modal.close(), [modal.id])

            return null
        }

        renderApp()
        await open(() => (
            <HeadlessModal reloadOnClose={{ only: ['users'] }}>
                <CloseOnMount />
            </HeadlessModal>
        ))

        expect(router.reload).toHaveBeenCalledOnce()
        expect(router.reload).toHaveBeenCalledWith({ only: ['users'] })
    })
})
