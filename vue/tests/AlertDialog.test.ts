import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import { alert, confirm, putConfig, stack } from '../../common'
import { useModal, type HeadlessModalSlotProps } from '../src/context'
import HeadlessModal from '../src/HeadlessModal'
import Modal from '../src/Modal'
import ModalLink from '../src/ModalLink'
import { clickOn, dialogs, matchScreen, open, renderApp, settle } from './app'
import { components, modalPage, requests, respondWith, router } from './setup'

components.EditUser = defineComponent({ setup: () => () => h(Modal, null, () => h('p', 'Edit user')) })

components.Draft = defineComponent({
    setup() {
        useModal()!.guard(() => true, 'Discard the draft?')

        return () => h(Modal, null, () => h('p', 'Draft'))
    },
})

const button = (text: string) => [...document.querySelectorAll<HTMLButtonElement>('button')].find((element) => element.textContent === text)!

const link = (text: string) => [...document.querySelectorAll<HTMLAnchorElement>('a')].find((element) => element.textContent === text)!

const buttonsOf = (dialog: Element) => [...dialog.querySelectorAll('button')].map((element) => element.textContent)

const referenced = (dialog: Element, attribute: string) => document.getElementById(dialog.getAttribute(attribute)!)

const pressEscape = async (dialog: Element) => {
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
    await flushPromises()
}

describe('confirm and alert', () => {
    it('asks in an alert dialog in the look of the AlertDialog, focuses Cancel, and resolves to true once the user confirms', async () => {
        renderApp()
        const answer = confirm({ title: 'Delete Ann?', description: 'Her posts go too.' })
        await settle()
        const [dialog] = dialogs()

        expect(dialog.getAttribute('role')).toBe('alertdialog')
        expect(referenced(dialog, 'aria-labelledby')!.outerHTML).toBe(
            `<h2 class="im-modal-title text-lg font-semibold" id="${stack.modals[0].titleId}">Delete Ann?</h2>`,
        )
        expect(referenced(dialog, 'aria-describedby')!.textContent).toBe('Her posts go too.')
        expect(dialog.querySelector('.im-modal-wrapper')!.className).toContain('sm:max-w-iui-modal-lg')
        expect(dialog.querySelector('.im-close-button')).toBeNull()
        expect(buttonsOf(dialog.querySelector('.im-modal-footer')!)).toEqual(['Cancel', 'Confirm'])
        expect(button('Cancel').className).toContain('im-alert-dialog-cancel')
        expect(button('Confirm').className).toContain('im-alert-dialog-action')
        expect(button('Confirm').className).toContain('bg-iui-modal-foreground')
        expect(document.activeElement).toBe(button('Cancel'))

        button('Confirm').click()

        expect(await answer).toBe(true)
        await flushPromises()
        expect(dialogs()).toEqual([])
    })

    it('resolves to false on Cancel, Escape, and a click outside, whatever the config of other modals', async () => {
        putConfig({ type: 'slideover', modal: { closeExplicitly: true, maxWidth: '4xl', fullscreen: true, fullscreenBelow: 'md', sheetBelow: 'lg' } })
        // An alert stays a dialog in the middle of a phone's screen, like the browser's own
        matchScreen(true)
        renderApp()

        const dismissals = [() => button('Cancel').click(), () => pressEscape(dialogs()[0]), () => clickOn(document.querySelector('.im-modal-container')!)]

        for (const dismiss of dismissals) {
            const answer = confirm('Delete Ann?')
            await settle()

            expect(dialogs()[0].querySelector('.im-modal-wrapper')!.className).toBe('im-modal-wrapper w-full sm:max-w-iui-modal-lg')

            await dismiss()

            expect(await answer).toBe(false)
            await settle()
        }

        expect(dialogs()).toEqual([])
    })

    it('reloads nothing beneath once answered, also with reloadOnClose on in the config', async () => {
        putConfig('reloadOnClose', true)
        renderApp()

        for (const text of ['Cancel', 'Confirm']) {
            confirm('Delete Ann?')
            await settle()
            button(text).click()
            await settle()
        }

        expect(dialogs()).toEqual([])
        expect(router.reload).not.toHaveBeenCalled()
        expect(requests).toEqual([])
    })

    it('makes the action button red for the destructive variant, and gives an alert its button alone, with focus', async () => {
        renderApp()
        confirm({ title: 'Delete Ann?', confirmText: 'Delete', cancelText: 'Keep', variant: 'destructive' })
        await settle()

        expect(buttonsOf(dialogs()[0])).toEqual(['Keep', 'Delete'])
        expect(button('Delete').className).toContain('bg-iui-modal-destructive')
        expect(button('Delete').className).not.toContain('bg-iui-modal-foreground')

        stack.reset()
        await settle()
        putConfig('okText', 'Begrepen')
        const dismissed = alert({ title: 'Ann was deleted.' })
        await settle()
        const [dialog] = dialogs()

        expect(dialog.getAttribute('role')).toBe('alertdialog')
        expect(dialog.hasAttribute('aria-describedby')).toBe(false)
        expect(buttonsOf(dialog)).toEqual(['Begrepen'])
        expect(document.activeElement).toBe(button('Begrepen'))

        button('Begrepen').click()

        expect(await dismissed).toBeUndefined()
    })

    it('asks before a ModalLink with confirm opens its modal, and leaves it closed when the user cancels', async () => {
        renderApp(
            () => h(ModalLink, { href: '/users/1/edit', confirm: 'Edit Ann?' }, () => 'Edit Ann'),
            () => h(ModalLink, { href: '/users/2/edit', confirm: { title: 'Edit Bob?', confirmText: 'Edit' } }, () => 'Edit Bob'),
        )

        link('Edit Ann').click()
        await settle()

        expect(referenced(dialogs()[0], 'aria-labelledby')!.textContent).toBe('Edit Ann?')

        button('Cancel').click()
        await settle()

        expect(requests).toEqual([])
        expect(dialogs()).toEqual([])

        respondWith(modalPage('EditUser', '/users/2/edit'))
        link('Edit Bob').click()
        await settle()

        expect(requests).toEqual([])

        button('Edit').click()
        await settle()

        expect(requests.map((request) => request.url)).toEqual(['/users/2/edit'])
        expect(stack.modals.filter((modal) => modal.isOpen).map((modal) => modal.url)).toEqual(['/users/2/edit'])
        expect(document.body.textContent).toContain('Edit user')
    })

    it('asks guards with the alert dialog above the modal, and keeps the modal open while the user cancels', async () => {
        renderApp()
        respondWith(modalPage('Draft', '/drafts/1'))
        const draft = await open('/drafts/1')

        const dismissals = [() => button('Cancel').click(), () => pressEscape(dialogs()[1]), () => clickOn(dialogs()[1].querySelector('.im-modal-container')!)]

        for (const dismiss of dismissals) {
            await pressEscape(dialogs()[0])
            await settle()

            expect(dialogs()).toHaveLength(2)
            expect(dialogs()[1].getAttribute('role')).toBe('alertdialog')
            expect(referenced(dialogs()[1], 'aria-labelledby')!.textContent).toBe('Discard the draft?')
            expect(document.activeElement).toBe(button('Cancel'))

            await dismiss()
            await settle()

            expect(draft.isOpen).toBe(true)
            expect(dialogs()).toHaveLength(1)
        }

        document.querySelector<HTMLElement>('.im-close-button')!.click()
        await settle()
        button('Confirm').click()
        await settle()

        expect(await draft.closed).toEqual({ reason: 'close-button', result: undefined })
        expect(dialogs()).toEqual([])
    })

    it('opens the component of the alertDialog config for confirm(), alert(), the confirm prop of ModalLink, and guards', async () => {
        putConfig(
            'alertDialog',
            defineComponent({
                props: ['title', 'description', 'actionText', 'cancelText', 'variant'],
                setup: (props) => () =>
                    h(HeadlessModal, null, {
                        default: ({ close, resolve, afterLeave }: HeadlessModalSlotProps) =>
                            h('div', { class: 'my-alert-dialog', 'data-variant': props.variant }, [
                                h('h2', props.title),
                                props.description && h('p', props.description),
                                props.cancelText !== undefined && h('button', { onClick: () => (close(), afterLeave()) }, props.cancelText),
                                h('button', { onClick: () => (resolve(true), afterLeave()) }, props.actionText),
                            ]),
                    }),
            }),
        )
        renderApp(() => h(ModalLink, { href: '/users/1/edit', confirm: 'Edit Ann?' }, () => 'Edit Ann'))
        const custom = () => document.querySelector('.my-alert-dialog')

        const answer = confirm({ title: 'Delete Ann?', description: 'Her posts go too.', variant: 'destructive' })
        await settle()

        expect(dialogs()).toEqual([])
        expect(custom()!.outerHTML).toBe(
            '<div class="my-alert-dialog" data-variant="destructive"><h2>Delete Ann?</h2><p>Her posts go too.</p><button>Cancel</button><button>Confirm</button></div>',
        )

        button('Confirm').click()

        expect(await answer).toBe(true)

        const dismissed = alert('Ann was deleted.')
        await settle()

        expect(buttonsOf(custom()!)).toEqual(['OK'])

        button('OK').click()

        expect(await dismissed).toBeUndefined()

        link('Edit Ann').click()
        await settle()

        expect(custom()!.querySelector('h2')!.textContent).toBe('Edit Ann?')

        button('Cancel').click()
        await settle()

        expect(requests).toEqual([])

        respondWith(modalPage('Draft', '/drafts/1'))
        const draft = await open('/drafts/1')
        await pressEscape(dialogs()[0])
        await settle()

        expect(custom()!.querySelector('h2')!.textContent).toBe('Discard the draft?')

        button('Confirm').click()
        await settle()

        expect(await draft.closed).toEqual({ reason: 'escape', result: undefined })
        expect(custom()).toBeNull()
    })
})
