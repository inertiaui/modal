import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { describe, expect, it, vi } from 'vitest'

import { putConfig, stack, visitModal, type ClosePreventedEvent, type CloseReason } from '../../common'
import { useModal } from '../src/context'
import HeadlessModal from '../src/HeadlessModal'
import Modal from '../src/Modal'
import ModalLink from '../src/ModalLink'
import { ModalDescription, ModalTitle } from '../src/ModalParts'
import type { HeadlessModalProps } from '../src/types'
import { matchScreen, open, renderApp } from './app'
import { components, modalPage, respondLater, respondWith } from './setup'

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

        // The native dialog has the dialog role of its own, and nothing names it without a title
        expect(['role', 'aria-labelledby', 'aria-describedby'].filter((attribute) => dialog.hasAttribute(attribute))).toEqual([])
        expect(dialog.querySelector('.im-modal-positioner')!.className).toBe('im-modal-positioner flex min-h-full justify-center items-center')
        expect(dialog.querySelector('.im-modal-wrapper')!.className).toBe('im-modal-wrapper w-full sm:max-w-iui-modal-lg')

        const content = dialog.querySelector<HTMLElement>('.im-modal-content')!
        expect(content.dataset.inertiauiModalEntered).toBe('true')
        expect(content.dataset.state).toBe('open')
        expect(document.querySelector<HTMLElement>('.im-backdrop')!.dataset.state).toBe('open')
        expect(content.className).toBe(
            'im-modal-content relative outline-none rounded-iui-modal border border-iui-modal-border bg-iui-modal-surface p-iui-modal-padding text-iui-modal-foreground shadow-iui-modal',
        )
        // The content sits in the panel itself, without a body around it
        expect([...content.children].map((child) => child.tagName)).toEqual(['BUTTON', 'INPUT', 'BUTTON'])
        expect(content.querySelector('.im-close-button')!.textContent).toBe('Close')
        expect(document.activeElement).toBe(screen.getByText('First'))
    })

    it('calls onAfterEnter of the visit once the modal entered, once', async () => {
        renderApp()
        const onAfterEnter = vi.fn()
        const modal = await openEditUser({ onAfterEnter })

        expect(onAfterEnter).toHaveBeenCalledOnce()
        expect(modal.entered).toBe(true)

        await openEditUser()
        await act(async () => void modal.close())

        expect(onAfterEnter).toHaveBeenCalledOnce()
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

    it('renders a slideover at the top or bottom across the screen, with the look of the Sheet', async () => {
        renderApp()
        await openEditUser({ config: { slideover: true, position: 'bottom', maxWidth: '2xl' } })
        await openEditUser({ config: { slideover: true, position: 'top', scroll: 'outside' } })
        const [bottom, top] = dialogs()
        const classes = (dialog: HTMLElement, part: string) => dialog.querySelector(`.im-slideover-${part}`)!.className

        // Its content sets its height, up to the max height token while its body scrolls inside, and it ignores the max width
        expect(classes(bottom, 'positioner')).toBe('im-slideover-positioner flex h-full items-end overflow-clip')
        expect(classes(bottom, 'wrapper')).toBe('im-slideover-wrapper flex w-full max-h-(--iui-modal-slideover-max-height)')
        expect(classes(bottom, 'content')).toContain(
            'w-full flex flex-col gap-4 min-h-full border-iui-modal-border bg-iui-modal-surface p-iui-modal-slideover-padding',
        )
        expect(classes(top, 'positioner')).toBe('im-slideover-positioner flex min-h-full items-start overflow-clip')
        expect(classes(top, 'wrapper')).toBe('im-slideover-wrapper flex w-full')
        expect([bottom, top].map((dialog) => dialog.querySelector<HTMLElement>('.im-slideover-content')!.dataset.position)).toEqual(['bottom', 'top'])
        expect(classes(bottom, 'content')).toContain('data-[position=top]:border-b data-[position=bottom]:border-t')
    })

    it('merges the part classes of the config, the component, and the visit by part, and lets them win over the defaults', async () => {
        putConfig('modal.partClasses', { panel: 'rounded-2xl', title: 'text-xl', footer: 'justify-between' })
        putConfig('slideover.partClasses', { panel: 'bg-red-500' })

        components.Styled = () => (
            <Modal
                scroll="inside"
                partClasses={{ panel: 'p-8', body: 'px-2' }}
                header={<ModalTitle>Edit profile</ModalTitle>}
                footer={<button type="button">Cancel</button>}
            >
                <input aria-label="Name" />
            </Modal>
        )

        renderApp()
        respondWith(modalPage('Styled', '/styled'))
        await open('/styled', { config: { partClasses: { title: null, closeButton: 'top-2' } } })
        const content = dialogs()[0].querySelector<HTMLElement>('.im-modal-content')!

        // The component's panel replaces the config's, and p-8 replaces the padding token
        expect(content.className).toBe(
            'im-modal-content relative outline-none flex min-h-0 flex-col gap-4 rounded-iui-modal border border-iui-modal-border bg-iui-modal-surface text-iui-modal-foreground shadow-iui-modal p-8',
        )
        // The visit's null brings back the default title
        expect(content.querySelector('h2')!.className).toBe('im-modal-title text-lg leading-none font-semibold')
        expect(content.querySelector('.im-modal-body')!.className).toBe('im-modal-body -m-1 min-h-0 flex-auto overflow-y-auto p-1 px-2')
        expect(content.querySelector('.im-modal-footer')!.className).toContain('sm:justify-end justify-between')
        expect(content.querySelector('.im-close-button')!.className).toMatch(/absolute right-4 .* top-2$/)
        expect(content.querySelector('.im-close-button')!.className).not.toContain('top-4')
    })

    it('fills the screen when fullscreen, or below the breakpoint of fullscreenBelow, unless it is false', async () => {
        putConfig('modal.fullscreenBelow', 'md')
        renderApp()
        await openEditUser()
        await openEditUser({ config: { maxWidth: 'full' } }, { fullscreen: true })
        await openEditUser({ config: { fullscreenBelow: false } }, { fullscreenBelow: 'lg' })
        const [below, always, never] = dialogs().map((dialog) =>
            ['container', 'wrapper', 'content'].map((part) => dialog.querySelector(`.im-modal-${part}`)!.className.replace(`im-modal-${part} `, '')),
        )

        expect(below[0]).toBe('fixed inset-0 overflow-y-auto p-4 max-md:p-0!')
        expect(below[1]).toBe(
            'w-full sm:max-w-iui-modal-lg max-md:flex max-md:w-full! max-md:max-w-none! max-md:max-h-none! max-md:flex-col max-md:self-stretch',
        )
        expect(below[2]).toMatch(/shadow-iui-modal max-md:grow max-md:rounded-none! max-md:border-0! max-md:shadow-none!$/)
        // Fullscreen wins over the breakpoint
        expect(always[0]).toBe('fixed inset-0 overflow-y-auto p-4 p-0!')
        expect(always[1]).toBe('w-full sm:max-w-iui-modal-full flex w-full! max-w-none! max-h-none! flex-col self-stretch')
        expect(always[2]).toMatch(/shadow-iui-modal grow rounded-none! border-0! shadow-none!$/)
        expect(never.slice(0, 2)).toEqual(['fixed inset-0 overflow-y-auto p-4', 'w-full sm:max-w-iui-modal-lg'])
        expect(never[2]).toMatch(/shadow-iui-modal$/)
    })

    it('shows a modal or slideover as a bottom sheet below sheetBelow, unless it fills the screen, and follows the screen while open', async () => {
        const narrow = matchScreen(true)
        renderApp()
        await openEditUser({ config: { sheetBelow: 'md' } })
        await openEditUser({ config: { slideover: true, sheetBelow: 'md' } }, { swipeToClose: false })
        await openEditUser({ config: { sheetBelow: 'md' } }, { fullscreenBelow: 'md' })
        const [modal, slideover, fills] = dialogs()
        const part = (dialog: HTMLElement, name: string) => dialog.querySelector<HTMLElement>(`.im-modal-${name}, .im-slideover-${name}`)!
        const shown = (dialog: HTMLElement) => [part(dialog, 'content').hasAttribute('data-sheet'), part(dialog, 'content').dataset.position]

        expect(part(modal, 'container').className).toBe('im-modal-container fixed inset-0 overflow-y-auto')
        expect(part(modal, 'positioner').className).toBe('im-modal-positioner flex h-full items-end overflow-clip')
        expect(part(modal, 'wrapper').className).toBe('im-modal-wrapper flex w-full max-h-(--iui-modal-sheet-max-height)')
        expect(part(modal, 'content').className).toMatch(/overflow-y-auto .* rounded-t-iui-modal rounded-b-none! border-x-0! border-b-0!$/)
        expect(shown(modal)).toEqual([true, 'bottom'])
        expect(modal.querySelector('.im-sheet-handle')!.getAttribute('aria-hidden')).toBe('true')
        // Without swiping, there's nothing to grab
        expect(shown(slideover)).toEqual([true, 'bottom'])
        expect(slideover.querySelector('.im-sheet-handle')).toBeNull()
        // Fullscreen wins below its breakpoint, which covers all of the sheet's
        expect(shown(fills)).toEqual([false, 'center'])

        narrow(false)

        expect(stack.modals.map((open) => open.isOpen)).toEqual([true, true, true])
        expect(part(modal, 'container').className).toBe('im-modal-container fixed inset-0 overflow-y-auto p-4')
        expect(shown(modal)).toEqual([false, 'center'])
        expect(modal.querySelector('.im-sheet-handle')).toBeNull()
        expect(shown(slideover)).toEqual([false, 'right'])

        narrow(true)

        expect(shown(modal)).toEqual([true, 'bottom'])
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
    it('names and describes the dialog with the title and description props, by ids of each modal', async () => {
        components.Titled = () => (
            <Modal title="Edit user" description="Change the name of Ann.">
                <input aria-label="Name" />
            </Modal>
        )

        renderApp()
        respondWith(modalPage('Titled', '/titled'))
        respondWith(modalPage('Titled', '/titled'))
        const first = await open('/titled')
        const second = await open('/titled')
        const [bottom, top] = dialogs()
        const referenced = (dialog: HTMLElement, attribute: string) => document.getElementById(dialog.getAttribute(attribute) ?? '')

        expect(referenced(top, 'aria-labelledby')!.outerHTML).toBe(
            `<h2 id="${second.id}-title" class="im-modal-title text-lg leading-none font-semibold">Edit user</h2>`,
        )
        expect(referenced(top, 'aria-describedby')!.outerHTML).toBe(
            `<p id="${second.id}-description" class="im-modal-description text-iui-modal-muted-foreground text-sm">Change the name of Ann.</p>`,
        )
        expect(referenced(bottom, 'aria-labelledby')!.closest('.im-dialog')).toBe(bottom)
        expect([bottom.getAttribute('aria-labelledby'), bottom.getAttribute('aria-describedby')]).toEqual([first.titleId, first.descriptionId])
        expect(top.hasAttribute('role')).toBe(false)

        const content = top.querySelector('.im-modal-content')!
        expect(content.className).toContain('im-modal-content relative outline-none flex min-h-0 flex-col gap-4 rounded-iui-modal')
        expect(content.firstElementChild!.className).toBe('im-modal-header flex flex-col gap-2 text-center sm:text-left shrink-0')
        // Outside, the body doesn't scroll on its own, and the positioner keeps its height
        expect(content.querySelector('.im-modal-body')!.className).toBe('im-modal-body')
        expect(content.querySelector('.im-modal-body > input')).not.toBeNull()
        expect(top.querySelector('.im-modal-positioner')!.className).toContain('min-h-full')
    })

    it('points the dialog to a ModalTitle and ModalDescription in its content only while they render', async () => {
        function Toggled() {
            const [shown, setShown] = useState(true)

            return (
                <Modal>
                    {shown ? (
                        <>
                            <ModalTitle>Invite</ModalTitle>
                            <ModalDescription className="mt-1">They get an email.</ModalDescription>
                        </>
                    ) : (
                        <p>Invited</p>
                    )}
                    <button type="button" onClick={() => setShown(false)}>
                        Send
                    </button>
                </Modal>
            )
        }

        components.Toggled = Toggled

        renderApp()
        respondWith(modalPage('Toggled', '/toggled'))
        const modal = await open('/toggled')
        const [dialog] = dialogs()

        expect(dialog.getAttribute('aria-labelledby')).toBe(modal.titleId)
        expect(dialog.getAttribute('aria-describedby')).toBe(modal.descriptionId)
        expect(document.getElementById(modal.descriptionId)!.className).toBe('im-modal-description text-iui-modal-muted-foreground text-sm mt-1')

        await act(async () => fireEvent.click(screen.getByText('Send')))

        expect(dialog.hasAttribute('aria-labelledby')).toBe(false)
        expect(dialog.hasAttribute('aria-describedby')).toBe(false)
        expect([modal.labelledBy, modal.describedBy]).toEqual([null, null])
    })

    it('takes the alertdialog role from the component, the visit, or the config, also on the div dialog', async () => {
        components.Confirm = () => <Modal role="alertdialog" title="Delete Ann?" />

        renderApp()
        respondWith(modalPage('Confirm', '/confirm'))
        respondWith(modalPage('Confirm', '/confirm'))
        await open('/confirm')
        await open('/confirm', { config: { role: 'dialog' } })

        expect(dialogs().map((dialog) => dialog.getAttribute('role'))).toEqual(['alertdialog', null])

        await act(async () => stack.reset())
        putConfig({ useNativeDialog: false, role: 'alertdialog' })
        await openEditUser()
        await openEditUser({ config: { role: 'dialog' } })

        expect(dialogs().map((dialog) => [dialog.tagName, dialog.getAttribute('role')])).toEqual([
            ['DIV', 'alertdialog'],
            ['DIV', 'dialog'],
        ])
    })

    it('reads the label of the close button from the config', async () => {
        putConfig('closeLabel', 'Sluiten')
        renderApp()
        await openEditUser()

        expect(document.querySelector('.im-close-button')!.textContent).toBe('Sluiten')
    })

    it('scrolls only the body inside, between the header and footer, and gives the render functions its props', async () => {
        components.LongForm = () => (
            <Modal
                scroll="inside"
                header={<ModalTitle>Edit profile</ModalTitle>}
                footer={({ close }) => (
                    <button type="button" onClick={close}>
                        Cancel
                    </button>
                )}
            >
                <input aria-label="Name" />
            </Modal>
        )

        renderApp()
        respondWith(modalPage('LongForm', '/long-form'))
        const modal = await open('/long-form')
        const [dialog] = dialogs()
        const content = dialog.querySelector<HTMLElement>('.im-modal-content')!

        expect(dialog.querySelector('.im-modal-positioner')!.className).toBe('im-modal-positioner flex h-full justify-center items-center')
        expect(dialog.querySelector('.im-modal-wrapper')!.className).toBe('im-modal-wrapper w-full flex max-h-full flex-col sm:max-w-iui-modal-lg')
        expect(content.className).toContain('flex min-h-0 flex-col gap-4 rounded-iui-modal')
        expect([...content.children].map((child) => child.className)).toEqual([
            'im-modal-header flex flex-col gap-2 text-center sm:text-left shrink-0',
            'im-modal-body -m-1 min-h-0 flex-auto overflow-y-auto p-1',
            'im-modal-footer flex flex-col-reverse gap-2 sm:flex-row sm:justify-end shrink-0',
            expect.stringContaining('im-close-button'),
        ])
        expect(dialog.getAttribute('aria-labelledby')).toBe(modal.titleId)
        expect(document.activeElement).toBe(content.querySelector('.im-modal-body > input'))

        await act(async () => fireEvent.click(screen.getByText('Cancel')))

        expect(modal.state).toBe('closed')
    })

    it('scrolls a slideover inside by default, with the header and footer of the Sheet', async () => {
        components.Sheet = () => (
            <Modal title="Edit profile" description="Change your details." footer="Save">
                <input aria-label="Name" />
            </Modal>
        )

        renderApp()
        respondWith(modalPage('Sheet', '/sheet'))
        await open('/sheet', { config: { slideover: true } })
        const [inside] = dialogs()

        expect(inside.querySelector('.im-slideover-positioner')!.className.split(' ')).toContain('h-full')
        expect([...inside.querySelector('.im-slideover-content')!.children].map((child) => child.className)).toEqual([
            'im-slideover-header flex flex-col gap-1.5 shrink-0',
            'im-slideover-body -m-1 min-h-0 flex-auto overflow-y-auto p-1',
            'im-slideover-footer mt-auto flex flex-col gap-2 shrink-0',
            expect.stringContaining('im-close-button'),
        ])
        expect(inside.querySelector('h2')!.className).toBe('im-slideover-title font-semibold')
        expect(inside.querySelector('p')!.className).toBe('im-slideover-description text-iui-modal-muted-foreground text-sm')

        await act(async () => stack.reset())
        putConfig('slideover.scroll', 'outside')
        await openEditUser({ config: { slideover: true } })
        const [outside] = dialogs()

        expect(outside.querySelector('.im-slideover-positioner')!.className.split(' ')).toContain('min-h-full')
        expect(outside.querySelector('.im-slideover-positioner')!.className.split(' ')).not.toContain('h-full')
        expect(outside.querySelector('.im-slideover-body')).toBeNull()
    })

    it('opens a component as a modal with its props, and resolves the opener with its result', async () => {
        function Confirm({ message }: { message: string }) {
            const modal = useModal()!

            return (
                <Modal maxWidth="sm">
                    <p>{message}</p>
                    <button type="button" onClick={() => modal.resolve('yes')}>
                        Yes
                    </button>
                </Modal>
            )
        }

        renderApp()
        const modal = await open(Confirm, { props: { message: 'Delete Ann?' } })

        expect(screen.getByText('Delete Ann?')).toBeDefined()
        expect(dialogs()[0].querySelector('.im-modal-wrapper')!.className).toContain('sm:max-w-iui-modal-sm')

        await act(async () => fireEvent.click(screen.getByText('Yes')))

        expect(await modal.closed).toEqual({ reason: 'programmatic', result: 'yes' })
        expect(dialogs()).toEqual([])
    })

    it('shows the loading panel of an instant modal with the config of the visit, then its page in the same dialog', async () => {
        renderApp()
        const respond = respondLater()
        let visit: Promise<unknown> = Promise.resolve()

        await act(async () => {
            visit = visitModal('/users/1/edit', { instant: true, config: { maxWidth: 'xl' } })
            await new Promise((resolve) => setTimeout(resolve))
        })

        expect(dialogs()[0].querySelector('.im-loading')).not.toBeNull()
        expect(dialogs()[0].querySelector('.im-modal-wrapper')!.className).toContain('sm:max-w-iui-modal-xl')

        await act(async () => {
            respond(modalPage('EditUser', '/users/1/edit', { name: 'Ann' }))
            await visit
        })

        const [modal] = stack.modals
        expect(dialogs()).toHaveLength(1)
        expect(dialogs()[0].dataset.inertiauiModalId).toBe(modal.id)
        expect(document.querySelector('.im-loading')).toBeNull()
        expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('Ann')
        expect(document.querySelector('.im-modal-wrapper')!.className).toContain('sm:max-w-iui-modal-xl')
    })

    it('keeps the content of a kept local modal mounted and hidden while it is closed', async () => {
        renderApp()
        render(
            <Modal name="filters" keepMounted>
                <input aria-label="Search" />
            </Modal>,
        )

        const first = await open('#filters')
        const input = screen.getByLabelText<HTMLInputElement>('Search')
        fireEvent.change(input, { target: { value: 'ann' } })

        await act(async () => {
            await first.close()
        })

        const [dialog] = dialogs() as HTMLDialogElement[]
        expect(stack.modals).toEqual([])
        expect(dialog.hidden).toBe(true)
        expect(dialog.open).toBe(false)
        expect(screen.getByLabelText('Search', { selector: 'input' })).toBe(input)

        const second = await open('#filters')

        expect(second).toBe(first)
        expect(dialogs()).toEqual([dialog])
        expect(dialog.hidden).toBe(false)
        expect(dialog.open).toBe(true)
        expect(input.value).toBe('ann')
        expect(document.activeElement).toBe(input)
    })

    it('blocks the page or not as the visit that opens a kept local modal again asks', async () => {
        const root = document.documentElement
        renderApp()
        render(
            <Modal name="filters" keepMounted>
                <p>Filters</p>
            </Modal>,
        )

        const backdrop = () => document.querySelector<HTMLElement>('.im-backdrop')
        const reopen = async (modal: Awaited<ReturnType<typeof open>>, options = {}) => {
            await act(async () => {
                await modal.close()
            })

            return open('#filters', options)
        }

        const modal = await open('#filters')
        const [dialog] = dialogs()
        expect(dialog.className).not.toContain('pointer-events-none')
        expect(document.body.style.overflow).toBe('hidden')
        expect(backdrop()!.hidden).toBe(false)
        expect(root.hasAttribute('data-inertiaui-modal-open')).toBe(true)

        await reopen(modal, { config: { blocking: false } })
        expect((dialog as HTMLDialogElement).open).toBe(true)
        expect(dialog.className).toContain('pointer-events-none')
        expect(document.body.style.overflow).toBe('')
        await vi.waitFor(() => expect(backdrop()?.hidden ?? true).toBe(true))
        await vi.waitFor(() => expect(root.hasAttribute('data-inertiaui-modal-open')).toBe(false))

        // Without options, it blocks the page again, like the Modal does by default
        await reopen(modal)
        expect(dialog.className).not.toContain('pointer-events-none')
        expect(document.body.style.overflow).toBe('hidden')
        await vi.waitFor(() => expect(backdrop()!.hidden).toBe(false))
        expect(root.hasAttribute('data-inertiaui-modal-open')).toBe(true)
    })
})

describe('Modal dismissal and focus', () => {
    const cancel = (dialog: Element) => act(async () => void fireEvent(dialog, new Event('cancel', { cancelable: true })))
    const clickOutside = () => act(async () => clickOn(document.querySelector('.im-modal-container')!))

    it('turns off Escape alone with closeOnEscape, while an outside click still closes the modal', async () => {
        renderApp()
        const modal = await openEditUser({ config: { closeOnEscape: false } })

        await cancel(dialogs()[0])
        expect(modal.isOpen).toBe(true)

        await clickOutside()
        expect(modal.state).toBe('closed')
    })

    it('lets closeExplicitly win over closeOnEscape and closeOnClickOutside', async () => {
        renderApp()
        const modal = await openEditUser({ config: { closeExplicitly: true, closeOnEscape: true, closeOnClickOutside: true } })

        await cancel(dialogs()[0])
        await clickOutside()

        expect(modal.isOpen).toBe(true)
    })

    it.each([true, false])('keeps the modal open on a click in a data-inertiaui-portal element (native dialog: %s)', async (native) => {
        putConfig('useNativeDialog', native)
        renderApp()
        const modal = await openEditUser()

        // Such as a toast that a library appends to the dialog, outside the panel
        const toast = document.createElement('div')
        toast.setAttribute('data-inertiaui-portal', '')
        toast.innerHTML = '<button type="button">Undo</button>'
        dialogs()[0].append(toast)

        await act(async () => clickOn(screen.getByText('Undo')))
        expect(modal.isOpen).toBe(true)

        await clickOutside()
        expect(modal.state).toBe('closed')
    })

    it('emits close-prevented with what kept the modal open, to visitModal and Modal listeners', async () => {
        const fromComponent: ClosePreventedEvent[] = []
        components.Guarded = () => <Modal onClosePrevented={(event: ClosePreventedEvent) => fromComponent.push(event)}>Guarded</Modal>

        renderApp()
        const events: ClosePreventedEvent[] = []
        const onClosePrevented = (event: ClosePreventedEvent) => void events.push(event)
        const openGuarded = (options: Parameters<typeof open>[1]) => {
            respondWith(modalPage('Guarded', '/guarded'))

            return open('/guarded', { ...options, onClosePrevented })
        }

        const noEscape = await openGuarded({ config: { closeOnEscape: false } })
        await cancel(dialogs()[0])
        await clickOutside()
        expect(noEscape.state).toBe('closed')

        const noOutside = await openGuarded({ config: { closeOnClickOutside: false } })
        await clickOutside()
        await act(async () => void (await noOutside.close()))

        const explicit = await openGuarded({ config: { closeExplicitly: true } })
        await cancel(dialogs()[0])
        await clickOutside()
        await act(async () => void (await explicit.close()))

        const guarded = await openGuarded({ beforeClose: () => false })
        await cancel(dialogs()[0])
        await clickOutside()
        expect(guarded.isOpen).toBe(true)

        expect(events).toEqual([
            { reason: 'escape', preventedBy: 'closeOnEscape' },
            { reason: 'outside', preventedBy: 'closeOnClickOutside' },
            { reason: 'escape', preventedBy: 'closeExplicitly' },
            { reason: 'outside', preventedBy: 'closeExplicitly' },
            { reason: 'escape', preventedBy: 'beforeClose' },
            { reason: 'outside', preventedBy: 'beforeClose' },
        ])
        expect(fromComponent).toEqual(events)
    })

    it('passes close-prevented to the onClosePrevented prop of ModalLink', async () => {
        const events: ClosePreventedEvent[] = []

        render(
            <ModalLink href="/users/1/edit" closeOnEscape={false} onClosePrevented={(event: ClosePreventedEvent) => events.push(event)}>
                Edit
            </ModalLink>,
        )
        renderApp()
        respondWith(modalPage('EditUser', '/users/1/edit', { name: 'Ann' }))
        await act(async () => fireEvent.click(screen.getByText('Edit')))
        await vi.waitFor(() => expect(dialogs()).toHaveLength(1))

        await cancel(dialogs()[0])
        expect(events).toEqual([{ reason: 'escape', preventedBy: 'closeOnEscape' }])
    })

    it('pulses the panel with data-close-prevented, and removes it once its animation ends', async () => {
        renderApp()
        await openEditUser({ config: { closeExplicitly: true } })
        const panel = document.querySelector<HTMLElement>('.im-modal-content')!
        const values: Array<string | null> = []

        new MutationObserver(() => values.push(panel.getAttribute('data-close-prevented'))).observe(panel, {
            attributeFilter: ['data-close-prevented'],
        })

        await clickOutside()

        expect(values).toEqual(['outside', null])
    })

    it('focuses the initialFocus element over the autoFocus element, and the finalFocus element once it closes', async () => {
        components.Profile = () => (
            <Modal>
                <input aria-label="Name" autoFocus />
                <input aria-label="Email" id="email" />
            </Modal>
        )

        renderApp()
        const heading = document.createElement('h2')
        heading.tabIndex = -1
        heading.id = 'heading'
        document.body.append(heading)

        respondWith(modalPage('Profile', '/profile'))
        const modal = await open('/profile', { config: { initialFocus: '#email', finalFocus: '#heading' } })
        expect(document.activeElement).toBe(screen.getByLabelText('Email'))

        await act(async () => void (await modal.close()))
        expect(document.activeElement).toBe(heading)

        // A selector that matches nothing falls back to the autoFocus element
        respondWith(modalPage('Profile', '/profile'))
        await open('/profile', { config: { initialFocus: '#missing' } })
        expect(document.activeElement).toBe(screen.getByLabelText('Name'))
    })

    it('sets data-inertiaui-modal-open on the document element while a blocking modal is open', async () => {
        const isSet = () => document.documentElement.hasAttribute('data-inertiaui-modal-open')
        renderApp()

        const nonBlocking = await openEditUser({ config: { blocking: false } })
        expect(isSet()).toBe(false)
        await act(async () => void (await nonBlocking.close()))

        // A headless modal stays closing until it calls afterLeave(), like a dialog playing its leave transition
        components.HeadlessChild = () => <HeadlessModal>{() => <p>Child</p>}</HeadlessModal>

        const parent = await openEditUser()
        respondWith(modalPage('HeadlessChild', '/child'))
        const child = await open('/child')
        expect(isSet()).toBe(true)

        await act(async () => void (await child.close()))
        await act(() => new Promise((resolve) => setTimeout(resolve)))
        expect(child.state).toBe('closing')
        expect(isSet()).toBe(true)

        await act(async () => child.afterLeave())
        await act(() => new Promise((resolve) => setTimeout(resolve)))
        expect(stack.modals).toEqual([parent])
        expect(isSet()).toBe(true)

        await act(async () => void (await parent.close()))
        await vi.waitFor(() => expect(isSet()).toBe(false))
    })
})
