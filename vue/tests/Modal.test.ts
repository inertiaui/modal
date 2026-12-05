import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, onMounted, ref, Teleport } from 'vue'

import { putConfig, stack, type CloseReason } from '../../common'
import { useModal, type HeadlessModalSlotProps } from '../src/context'
import Modal from '../src/Modal'
import { ModalDescription, ModalTitle } from '../src/ModalParts'
import { clickOn, dialogs, open, renderApp } from './app'
import { components, modalPage, respondWith } from './setup'

components.EditUser = defineComponent({
    props: { name: String },
    setup: (props) => () => h(Modal, null, () => [h('button', { type: 'button' }, 'First'), h('input', { 'aria-label': 'Name', value: props.name })]),
})

components.Narrow = defineComponent({
    setup: () => () => h(Modal, { maxWidth: 'sm', position: 'top', closeButton: false, slideover: true }, () => 'Narrow'),
})

const byText = (text: string) => [...document.querySelectorAll<HTMLElement>('button, p, input')].find((element) => element.textContent === text)!

async function openEditUser(options: Parameters<typeof open>[1] = {}) {
    respondWith(modalPage('EditUser', '/users/1/edit', { name: 'Ann' }))

    return open('/users/1/edit', options)
}

const cancel = async (dialog: Element) => {
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
    await flushPromises()
}

describe('Modal', () => {
    it('renders a native dialog with the look of the Dialog and the markup hooks', async () => {
        renderApp()
        const modal = await openEditUser()
        const [dialog] = dialogs()

        expect(dialog.tagName).toBe('DIALOG')
        expect((dialog as HTMLDialogElement).open).toBe(true)
        expect(dialog.className).toContain('im-dialog im-modal-dialog')
        expect(dialog.dataset.inertiauiModalId).toBe(modal.id)
        expect(dialog.dataset.inertiauiModalIndex).toBe('0')
        expect(dialog.querySelector('.im-modal-container > .im-modal-positioner > .im-modal-wrapper')!.className).toContain('sm:max-w-iui-modal-lg')

        // The native dialog has the dialog role of its own, and nothing names it without a title
        expect(['role', 'aria-labelledby', 'aria-describedby'].filter((attribute) => dialog.hasAttribute(attribute))).toEqual([])
        expect(dialog.querySelector('.im-modal-positioner')!.className).toBe('im-modal-positioner flex min-h-full justify-center items-center')
        expect(dialog.querySelector('.im-modal-wrapper')!.className).toBe('im-modal-wrapper w-full sm:max-w-iui-modal-lg')

        const content = dialog.querySelector<HTMLElement>('.im-modal-wrapper > .im-modal-content')!
        expect(content.dataset.inertiauiModalEntered).toBe('true')
        expect(content.dataset.position).toBe('center')
        expect(content.className).toBe(
            'im-modal-content relative outline-none p-iui-modal-padding rounded-iui-modal border border-iui-modal-border bg-iui-modal-surface text-iui-modal-foreground shadow-iui-modal',
        )
        // The content sits in the panel itself, without a body around it
        expect([...content.children].map((child) => child.tagName)).toEqual(['BUTTON', 'INPUT', 'BUTTON'])
        expect(content.querySelector('.im-close-button')!.textContent).toBe('Close')
        expect(dialog.querySelector(':scope > .im-modal-portal')).not.toBeNull()
        expect(document.querySelectorAll('body > .im-backdrop')).toHaveLength(1)
        expect(document.activeElement).toBe(byText('First'))
    })

    it('closes with Escape, the close button, and a click outside, and passes the reason', async () => {
        renderApp()
        const reasons: CloseReason[] = []
        const beforeClose = ({ reason }: { reason: CloseReason }) => void reasons.push(reason)

        await openEditUser({ beforeClose })
        await cancel(dialogs()[0])

        await openEditUser({ beforeClose })
        document.querySelector<HTMLElement>('.im-close-button')!.click()
        await flushPromises()

        await openEditUser({ beforeClose })
        clickOn(document.querySelector('.im-modal-container')!)
        await flushPromises()

        expect(reasons).toEqual(['escape', 'close-button', 'outside'])
        expect(stack.modals).toEqual([])
        expect(dialogs()).toEqual([])
        await vi.waitFor(() => expect(document.querySelector('.im-backdrop')).toBeNull())
    })

    it('closes on an outside click only when the pointer went down and up outside too (#207)', async () => {
        renderApp()
        const modal = await openEditUser()
        const container = document.querySelector('.im-modal-container')!
        const content = document.querySelector('.im-modal-content')!

        // Selecting text in the panel and releasing outside it
        clickOn(container, content, container)
        await flushPromises()
        expect(modal.isOpen).toBe(true)

        // Pressing outside and releasing on the panel
        clickOn(container, container, content)
        await flushPromises()
        expect(modal.isOpen).toBe(true)
    })

    it('stays open on Escape and outside clicks when it closes explicitly, or not on outside clicks', async () => {
        renderApp()
        const closeExplicitly = await openEditUser({ config: { closeExplicitly: true } })

        await cancel(dialogs()[0])
        clickOn(document.querySelector('.im-modal-container')!)
        await flushPromises()
        expect(closeExplicitly.isOpen).toBe(true)

        stack.reset()
        await flushPromises()
        const noOutside = await openEditUser({ config: { closeOnClickOutside: false } })

        clickOn(document.querySelector('.im-modal-container')!)
        await flushPromises()
        expect(noOutside.isOpen).toBe(true)
    })

    it('leaves outside clicks and Escape to the modal on top', async () => {
        renderApp()
        const first = await openEditUser()
        const second = await openEditUser()
        const [bottom, top] = dialogs()

        expect(document.querySelectorAll('.im-backdrop')).toHaveLength(1)
        expect([bottom.style.zIndex, top.style.zIndex]).toEqual(['50', '51'])

        await cancel(bottom)
        clickOn(bottom.querySelector('.im-modal-container')!)
        await flushPromises()
        expect(first.isOpen).toBe(true)
        expect(second.isOpen).toBe(true)

        const [bottomPanel, topPanel] = [bottom, top].map((dialog) => dialog.querySelector<HTMLElement>('.im-modal-content')!)
        expect(bottomPanel.dataset.stack).toBe('cascade')
        await vi.waitFor(() => expect(bottomPanel.dataset.stackDepth).toBe('1'))
        expect(topPanel.dataset.stackDepth).toBeUndefined()

        clickOn(top.querySelector('.im-modal-container')!)
        await flushPromises()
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
        expect(dialog.querySelector('.im-slideover-container > .im-slideover-positioner')!.className).toContain('justify-end')
        expect(dialog.querySelector('.im-slideover-wrapper')!.className).toContain('w-3/4 sm:max-w-iui-modal-sm')
        expect(content.dataset.position).toBe('right')
        expect(content.className).toContain('p-iui-modal-slideover-padding')
        expect(content.className).toContain('data-[position=right]:border-l')
    })

    it('takes the config of the visit over the props of the component, over the defaults', async () => {
        renderApp()
        respondWith(modalPage('Narrow', '/narrow'))
        await open('/narrow', { config: { maxWidth: '3xl', stack: 'hide' } })
        const [dialog] = dialogs()

        expect(dialog.className).toContain('im-slideover-dialog')
        expect(dialog.querySelector('.im-slideover-wrapper')!.className).toContain('sm:max-w-iui-modal-3xl')
        expect(dialog.querySelector<HTMLElement>('.im-slideover-content')!.dataset.position).toBe('top')
        expect(dialog.querySelector<HTMLElement>('.im-slideover-content')!.dataset.stack).toBe('hide')
        expect(dialog.querySelector('.im-close-button')).toBeNull()
    })

    it('reads the type of a server-side ModalConfig, which sends slideover false without one', async () => {
        renderApp()
        respondWith(modalPage('Narrow', '/narrow'))
        await open('/narrow', { config: { type: null, slideover: false } as never })
        await openEditUser({ config: { type: 'slideover', slideover: true } as never })

        expect(dialogs().map((dialog) => dialog.className.includes('im-slideover-dialog'))).toEqual([true, true])
    })

    it('renders a div with a focus trap when the native dialog is turned off', async () => {
        putConfig('useNativeDialog', false)
        renderApp()
        const modal = await openEditUser()
        const [dialog] = dialogs()
        const app = document.body.firstElementChild as HTMLElement

        expect(dialog.tagName).toBe('DIV')
        expect(dialog.getAttribute('role')).toBe('dialog')
        expect(dialog.getAttribute('aria-modal')).toBe('true')
        expect(app.inert).toBe(true)
        expect(document.body.style.overflow).toBe('hidden')
        expect(document.activeElement).toBe(byText('First'))

        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
        await flushPromises()

        expect(modal.state).toBe('closed')
        expect(app.inert).toBe(false)
        expect(document.body.style.overflow).toBe('')
    })

    it('leaves the page interactive when it does not block (#187)', async () => {
        renderApp()
        const modal = await openEditUser({ config: { blocking: false } })
        const [dialog] = dialogs()

        expect((dialog as HTMLDialogElement).open).toBe(true)
        expect(dialog.className).toContain('pointer-events-none')
        expect(dialog.querySelector('.im-modal-wrapper')!.className).toContain('pointer-events-auto')
        expect(document.body.style.overflow).toBe('')
        expect(document.querySelector('.im-backdrop')).toBeNull()

        // Clicks outside go to the page
        clickOn(document.querySelector('.im-modal-container')!)
        await flushPromises()
        expect(modal.isOpen).toBe(true)
    })

    it('renders into a portal target (#189), and gives popovers a container inside the dialog (#213)', async () => {
        const target = document.createElement('div')
        target.id = 'modals'
        document.body.append(target)

        const Popover = defineComponent({
            setup() {
                const modal = useModal()!

                return () =>
                    modal.portalContainer.value ? h(Teleport, { to: modal.portalContainer.value }, h('button', { type: 'button' }, 'In popover')) : null
            },
        })

        components.WithPopover = defineComponent({ setup: () => () => h(Modal, null, () => h(Popover)) })

        renderApp()
        respondWith(modalPage('WithPopover', '/popover'))
        const modal = await open('/popover', { config: { portal: '#modals' } })
        await flushPromises()
        const button = byText('In popover')

        expect(target.querySelector('.im-dialog')).not.toBeNull()
        expect(button.closest('.im-modal-portal')).toBe(modal.portalContainer)

        clickOn(button)
        await flushPromises()
        expect(modal.isOpen).toBe(true)
        target.remove()
    })

    it('gives focus to an autofocus element, or leaves it where it already is (#293)', async () => {
        components.WithAutofocus = defineComponent({
            setup: () => () => h(Modal, null, () => [h('button', { type: 'button' }, 'First'), h('input', { 'aria-label': 'Search', autofocus: true })]),
        })

        const FocusOnMount = defineComponent({
            setup() {
                const input = ref<HTMLInputElement | null>(null)
                onMounted(() => input.value!.focus())

                return () => h('input', { ref: input, 'aria-label': 'Name' })
            },
        })

        components.WithFocusedField = defineComponent({
            setup: () => () => h(Modal, null, () => [h('button', { type: 'button' }, 'First'), h(FocusOnMount)]),
        })

        renderApp()
        respondWith(modalPage('WithAutofocus', '/search'))
        await open('/search')

        expect(document.activeElement).toBe(document.querySelector('input[aria-label="Search"]'))

        respondWith(modalPage('WithFocusedField', '/name'))
        await open('/name')

        expect(document.activeElement).toBe(document.querySelector('input[aria-label="Name"]'))
    })
    it('names and describes the dialog with the title and description props, by ids of each modal', async () => {
        components.Titled = defineComponent({
            setup: () => () => h(Modal, { title: 'Edit user', description: 'Change the name of Ann.' }, () => h('input', { 'aria-label': 'Name' })),
        })

        renderApp()
        respondWith(modalPage('Titled', '/titled'))
        respondWith(modalPage('Titled', '/titled'))
        const first = await open('/titled')
        const second = await open('/titled')
        const [bottom, top] = dialogs()
        const referenced = (dialog: HTMLElement, attribute: string) => document.getElementById(dialog.getAttribute(attribute) ?? '')

        expect(referenced(top, 'aria-labelledby')!.outerHTML).toBe(
            `<h2 class="im-modal-title text-lg leading-none font-semibold" id="${second.id}-title">Edit user</h2>`,
        )
        expect(referenced(top, 'aria-describedby')!.outerHTML).toBe(
            `<p class="im-modal-description text-iui-modal-muted-foreground text-sm" id="${second.id}-description">Change the name of Ann.</p>`,
        )
        expect(referenced(bottom, 'aria-labelledby')!.closest('.im-dialog')).toBe(bottom)
        expect([bottom.getAttribute('aria-labelledby'), bottom.getAttribute('aria-describedby')]).toEqual([first.titleId, first.descriptionId])
        expect(top.hasAttribute('role')).toBe(false)

        const content = top.querySelector('.im-modal-content')!
        expect(content.className).toContain('im-modal-content relative outline-none flex min-h-0 flex-col gap-4 p-iui-modal-padding')
        expect(content.firstElementChild!.className).toBe('im-modal-header flex flex-col gap-2 text-center sm:text-left shrink-0')
        // Outside, the body doesn't scroll on its own, and the positioner keeps its height
        expect(content.querySelector('.im-modal-body')!.className).toBe('im-modal-body')
        expect(content.querySelector('.im-modal-body > input')).not.toBeNull()
        expect(top.querySelector('.im-modal-positioner')!.className).toContain('min-h-full')
    })

    it('points the dialog to a ModalTitle and ModalDescription in its content only while they render', async () => {
        const shown = ref(true)

        components.Toggled = defineComponent({
            setup: () => () =>
                h(Modal, null, () =>
                    shown.value ? [h(ModalTitle, null, () => 'Invite'), h(ModalDescription, { class: 'mt-1' }, () => 'They get an email.')] : h('p', 'Invited'),
                ),
        })

        renderApp()
        respondWith(modalPage('Toggled', '/toggled'))
        const modal = await open('/toggled')
        const [dialog] = dialogs()

        expect(dialog.getAttribute('aria-labelledby')).toBe(modal.titleId)
        expect(dialog.getAttribute('aria-describedby')).toBe(modal.descriptionId)
        expect(document.getElementById(modal.descriptionId)!.className).toBe('im-modal-description text-iui-modal-muted-foreground text-sm mt-1')

        shown.value = false
        await flushPromises()

        expect(dialog.hasAttribute('aria-labelledby')).toBe(false)
        expect(dialog.hasAttribute('aria-describedby')).toBe(false)
        expect([modal.labelledBy, modal.describedBy]).toEqual([null, null])
    })

    it('takes the alertdialog role from the component, the visit, or the config, also on the div dialog', async () => {
        components.Confirm = defineComponent({ setup: () => () => h(Modal, { role: 'alertdialog', title: 'Delete Ann?' }) })

        renderApp()
        respondWith(modalPage('Confirm', '/confirm'))
        respondWith(modalPage('Confirm', '/confirm'))
        await open('/confirm')
        await open('/confirm', { config: { role: 'dialog' } })

        expect(dialogs().map((dialog) => dialog.getAttribute('role'))).toEqual(['alertdialog', null])

        stack.reset()
        await flushPromises()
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

    it('scrolls only the body inside, between the header and footer, and gives the slots its props', async () => {
        components.LongForm = defineComponent({
            setup: () => () =>
                h(
                    Modal,
                    { scroll: 'inside' },
                    {
                        header: () => h(ModalTitle, null, () => 'Edit profile'),
                        default: () => h('input', { 'aria-label': 'Name' }),
                        footer: ({ close }: HeadlessModalSlotProps) => h('button', { type: 'button', onClick: close }, 'Cancel'),
                    },
                ),
        })

        renderApp()
        respondWith(modalPage('LongForm', '/long-form'))
        const modal = await open('/long-form')
        const [dialog] = dialogs()
        const content = dialog.querySelector<HTMLElement>('.im-modal-content')!

        expect(dialog.querySelector('.im-modal-positioner')!.className).toBe('im-modal-positioner flex h-full justify-center items-center')
        expect(dialog.querySelector('.im-modal-wrapper')!.className).toBe('im-modal-wrapper w-full flex max-h-full flex-col sm:max-w-iui-modal-lg')
        expect(content.className).toContain('flex min-h-0 flex-col gap-4 p-iui-modal-padding rounded-iui-modal')
        expect([...content.children].map((child) => child.className)).toEqual([
            'im-modal-header flex flex-col gap-2 text-center sm:text-left shrink-0',
            'im-modal-body -m-1 min-h-0 flex-auto overflow-y-auto p-1',
            'im-modal-footer flex flex-col-reverse gap-2 sm:flex-row sm:justify-end shrink-0',
            expect.stringContaining('im-close-button'),
        ])
        expect(dialog.getAttribute('aria-labelledby')).toBe(modal.titleId)
        expect(document.activeElement).toBe(content.querySelector('.im-modal-body > input'))

        byText('Cancel').click()
        await flushPromises()

        expect(modal.state).toBe('closed')
    })

    it('scrolls a slideover inside by default, with the header and footer of the Sheet', async () => {
        components.Sheet = defineComponent({
            setup: () => () =>
                h(
                    Modal,
                    { title: 'Edit profile', description: 'Change your details.' },
                    { default: () => h('input', { 'aria-label': 'Name' }), footer: () => 'Save' },
                ),
        })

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

        stack.reset()
        await flushPromises()
        putConfig('slideover.scroll', 'outside')
        await openEditUser({ config: { slideover: true } })
        const [outside] = dialogs()

        expect(outside.querySelector('.im-slideover-positioner')!.className.split(' ')).toContain('min-h-full')
        expect(outside.querySelector('.im-slideover-positioner')!.className.split(' ')).not.toContain('h-full')
        expect(outside.querySelector('.im-slideover-body')).toBeNull()
    })
})
