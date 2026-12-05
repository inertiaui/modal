import { act, fireEvent, screen } from '@testing-library/react'
import { createPortal } from 'react-dom'
import { describe, expect, it, vi } from 'vitest'

import { putConfig, stack, type CloseReason } from '../../common'
import { useModal } from '../src/context'
import Modal from '../src/Modal'
import type { HeadlessModalProps } from '../src/types'
import { open, renderApp } from './app'
import { components, modalPage, respondWith } from './setup'

function EditUser({ name, ...props }: { name: string } & HeadlessModalProps) {
    return (
        <Modal {...props}>
            <button type="button">First</button>
            <input aria-label="Name" defaultValue={name} />
        </Modal>
    )
}

components.EditUser = EditUser

const dialogs = () => [...document.querySelectorAll<HTMLElement>('.im-dialog')]

async function openEditUser(options: Parameters<typeof open>[1] = {}, props: Record<string, unknown> = {}) {
    respondWith(modalPage('EditUser', '/users/1/edit', { name: 'Ann', ...props }))

    return open('/users/1/edit', options)
}

function clickOn(element: Element, pointerDownOn: Element = element) {
    fireEvent.pointerDown(pointerDownOn)
    fireEvent.click(element)
}

describe('Modal', () => {
    it('renders a native dialog with the look of the Dialog and the markup hooks', async () => {
        renderApp()
        const modal = await openEditUser()
        const [dialog] = dialogs()

        expect(dialog.tagName).toBe('DIALOG')
        expect((dialog as HTMLDialogElement).open).toBe(true)
        expect(dialog.className).toContain('im-modal-dialog')
        expect(dialog.dataset.inertiauiModalId).toBe(modal.id)
        expect(dialog.dataset.inertiauiModalIndex).toBe('0')
        expect(dialog.querySelector('.im-modal-wrapper')!.className).toContain('sm:max-w-iui-modal-lg')

        const content = dialog.querySelector<HTMLElement>('.im-modal-content')!
        expect(content.dataset.inertiauiModalEntered).toBe('true')
        expect(content.className).toContain('p-iui-modal-padding rounded-iui-modal border border-iui-modal-border bg-iui-modal-surface')
        expect(content.querySelector('.im-close-button')).not.toBeNull()
        expect(document.activeElement).toBe(screen.getByText('First'))
    })

    it('closes with Escape, the close button, and a click outside, and passes the reason', async () => {
        renderApp()
        const reasons: CloseReason[] = []
        const beforeClose = ({ reason }: { reason: CloseReason }) => void reasons.push(reason)

        await openEditUser({ beforeClose })
        await act(async () => void fireEvent(dialogs()[0], new Event('cancel', { cancelable: true })))

        await openEditUser({ beforeClose })
        await act(async () => fireEvent.click(document.querySelector('.im-close-button')!))

        await openEditUser({ beforeClose })
        await act(async () => clickOn(document.querySelector('.im-modal-container')!))

        expect(reasons).toEqual(['escape', 'close-button', 'outside'])
        expect(stack.modals).toEqual([])
        expect(dialogs()).toEqual([])
    })

    it('closes on an outside click only when the pointer went down outside too (#207)', async () => {
        renderApp()
        const modal = await openEditUser()
        const container = document.querySelector('.im-modal-container')!

        // Selecting text in the panel and releasing outside it
        await act(async () => clickOn(container, document.querySelector('.im-modal-content')!))
        expect(modal.isOpen).toBe(true)

        // Pressing outside and releasing on the panel
        await act(async () => clickOn(document.querySelector('.im-modal-content')!, container))
        expect(modal.isOpen).toBe(true)
    })

    it('stays open on Escape and outside clicks when it closes explicitly, or not on outside clicks', async () => {
        renderApp()
        const closeExplicitly = await openEditUser({ config: { closeExplicitly: true } })

        await act(async () => void fireEvent(dialogs()[0], new Event('cancel', { cancelable: true })))
        await act(async () => clickOn(document.querySelector('.im-modal-container')!))
        expect(closeExplicitly.isOpen).toBe(true)

        await act(async () => stack.reset())
        respondWith(modalPage('EditUser', '/users/1/edit', { name: 'Ann' }))
        const noOutside = await open('/users/1/edit', { config: { closeOnClickOutside: false } })

        await act(async () => clickOn(document.querySelector('.im-modal-container')!))
        expect(noOutside.isOpen).toBe(true)
    })

    it('leaves outside clicks and Escape to the modal on top', async () => {
        renderApp()
        const first = await openEditUser()
        const second = await openEditUser()
        const [bottom, top] = dialogs()

        await act(async () => clickOn(bottom.querySelector('.im-modal-container')!))
        expect(first.isOpen).toBe(true)

        const [bottomPanel, topPanel] = [bottom, top].map((dialog) => dialog.querySelector<HTMLElement>('.im-modal-content')!)
        expect(bottomPanel.dataset.stack).toBe('cascade')
        await vi.waitFor(() => expect(bottomPanel.dataset.stackDepth).toBe('1'))
        expect(topPanel.dataset.stackDepth).toBeUndefined()

        await act(async () => clickOn(top.querySelector('.im-modal-container')!))
        expect(second.state).toBe('closed')
        expect(first.isOpen).toBe(true)
        await vi.waitFor(() => expect(bottomPanel.dataset.stackDepth).toBeUndefined())
    })

    it('renders a slideover with the look of the Sheet', async () => {
        renderApp()
        await openEditUser({ config: { slideover: true } })
        const [dialog] = dialogs()
        const content = dialog.querySelector<HTMLElement>('.im-slideover-content')!

        expect(dialog.className).toContain('im-slideover-dialog')
        expect(dialog.querySelector('.im-slideover-positioner')!.className).toContain('justify-end')
        expect(dialog.querySelector('.im-slideover-wrapper')!.className).toContain('w-3/4 sm:max-w-iui-modal-sm')
        expect(content.dataset.position).toBe('right')
        expect(content.className).toContain('p-iui-modal-slideover-padding')
        expect(content.className).toContain('data-[position=right]:border-l')
    })

    it('takes the config of the visit over the props of the component, over the defaults', async () => {
        renderApp()
        await openEditUser({ config: { maxWidth: '3xl' } }, { maxWidth: 'sm', position: 'top', closeButton: false, stack: 'dim' })
        const [dialog] = dialogs()

        expect(dialog.querySelector('.im-modal-wrapper')!.className).toContain('sm:max-w-iui-modal-3xl')
        expect(dialog.querySelector('.im-modal-positioner')!.className).toContain('items-start')
        expect(dialog.querySelector('.im-close-button')).toBeNull()
        expect(dialog.querySelector<HTMLElement>('.im-modal-content')!.dataset.stack).toBe('dim')
    })

    it('reads the type of a server-side ModalConfig, which sends slideover false without one', async () => {
        renderApp()
        await openEditUser({ config: { type: null, slideover: false } as never }, { slideover: true })
        await openEditUser({ config: { type: 'slideover', slideover: true } as never })

        expect(dialogs().map((dialog) => dialog.className.includes('im-slideover-dialog'))).toEqual([true, true])
    })

    it('renders a div with a focus trap when the native dialog is turned off', async () => {
        putConfig('useNativeDialog', false)
        renderApp()
        const modal = await openEditUser()
        const [dialog] = dialogs()

        expect(dialog.tagName).toBe('DIV')
        expect(dialog.getAttribute('role')).toBe('dialog')
        expect(dialog.getAttribute('aria-modal')).toBe('true')
        expect(document.getElementById('root') ?? document.body.firstElementChild).toHaveProperty('inert', true)
        expect(document.activeElement).toBe(screen.getByText('First'))

        await act(async () => fireEvent.keyDown(document, { key: 'Escape' }))
        expect(modal.state).toBe('closed')
    })

    it('leaves the page interactive when it does not block (#187)', async () => {
        renderApp()
        await openEditUser({ config: { blocking: false } })
        const [dialog] = dialogs()

        expect((dialog as HTMLDialogElement).open).toBe(true)
        expect(dialog.className).toContain('pointer-events-none')
        expect(dialog.querySelector('.im-modal-wrapper')!.className).toContain('pointer-events-auto')
        expect(document.body.style.overflow).toBe('')
        expect(document.querySelector<HTMLElement>('.im-backdrop')!.hidden).toBe(true)
    })

    it('shares one backdrop between the modals of the stack', async () => {
        renderApp()
        const first = await openEditUser()
        await openEditUser()

        expect(document.querySelectorAll('.im-backdrop')).toHaveLength(1)
        expect(document.querySelector<HTMLElement>('.im-backdrop')!.hidden).toBe(false)

        await act(async () => void first.close())

        expect(document.querySelector<HTMLElement>('.im-backdrop')!.hidden).toBe(true)
    })

    it('renders into a portal target (#189), and gives popovers a container inside the dialog (#213)', async () => {
        const target = document.createElement('div')
        target.id = 'modals'
        document.body.append(target)

        function Popover() {
            const modal = useModal()

            return modal?.portalContainer ? createPortal(<button type="button">In popover</button>, modal.portalContainer) : null
        }

        components.WithPopover = () => (
            <Modal>
                <Popover />
            </Modal>
        )

        renderApp()
        respondWith(modalPage('WithPopover', '/popover'))
        const modal = await open('/popover', { config: { portal: '#modals' } })
        const button = screen.getByText('In popover')

        expect(target.querySelector('.im-dialog')).not.toBeNull()
        expect(button.closest('.im-modal-portal')).toBe(modal.portalContainer)

        await act(async () => clickOn(button))
        expect(modal.isOpen).toBe(true)
        target.remove()
    })

    it('gives focus to an autoFocus element, or leaves it where it already is (#293)', async () => {
        components.WithAutoFocus = () => (
            <Modal>
                <button type="button">First</button>
                <input aria-label="Search" autoFocus />
            </Modal>
        )

        renderApp()
        respondWith(modalPage('WithAutoFocus', '/search'))
        await open('/search')

        expect(document.activeElement).toBe(screen.getByLabelText('Search'))
    })
})
