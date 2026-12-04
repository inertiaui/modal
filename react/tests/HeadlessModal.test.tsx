import { act, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { stack, visitModal, type Modal as ModalInstance } from '../../common'
import { useModal, useModalStack } from '../src/context'
import HeadlessModal from '../src/HeadlessModal'
import Modal from '../src/Modal'
import type { HeadlessModalRenderProps, ModalRef } from '../src/types'
import { open, renderApp } from './app'
import { components, modalPage, page, respondWith } from './setup'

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
        respondWith(modalPage('Headless', '/headless', { title: 'Hello' }))
        const modal = await open('/headless')

        expect(screen.getByText('Hello')).toBeDefined()
        expect(received).toMatchObject({
            id: modal.id,
            index: 0,
            isOpen: true,
            onTopOfStack: true,
            shouldRender: true,
            modalContext: modal,
            title: 'Hello',
            config: { slideover: false, maxWidth: 'xl', closeButton: true, blocking: true, position: 'center' },
        })

        // Without a transition of its own, a headless modal leaves once its UI calls afterLeave
        await act(async () => void received!.close())
        expect(modal.state).toBe('closing')

        await act(async () => received!.afterLeave())
        expect(stack.modals).toEqual([])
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

        await act(async () => screen.getByText('Close Sure? at 0').click())

        expect(stack.modals).toEqual([])
        expect(screen.queryByText('Sure?')).toBeNull()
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

        expect(events).toEqual(['success', 'blur', 'saved Ann', 'focus', 'close', 'after-leave'])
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
})
