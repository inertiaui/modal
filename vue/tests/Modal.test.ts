import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, onMounted, ref, Teleport } from 'vue'

import { putConfig, stack, type CloseReason } from '../../common'
import { useModal } from '../src/context'
import Modal from '../src/Modal'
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

        const content = dialog.querySelector<HTMLElement>('.im-modal-wrapper > .im-modal-content')!
        expect(content.dataset.inertiauiModalEntered).toBe('true')
        expect(content.dataset.position).toBe('center')
        expect(content.className).toContain('p-iui-modal-padding rounded-iui-modal border border-iui-modal-border bg-iui-modal-surface')
        expect(content.querySelector('.im-close-button')).not.toBeNull()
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
})
