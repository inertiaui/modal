import { act, fireEvent, render } from '@testing-library/react'
import { useEffect } from 'react'
import { describe, expect, it } from 'vitest'

import { alert, confirm, putConfig, stack, type AlertDialogProps } from '../../common'
import { useModal } from '../src/context'
import HeadlessModal from '../src/HeadlessModal'
import Modal from '../src/Modal'
import ModalLink from '../src/ModalLink'
import { matchScreen, open, renderApp } from './app'
import { components, modalPage, requests, respondWith, router } from './setup'

components.EditUser = () => (
    <Modal>
        <p>Edit user</p>
    </Modal>
)

components.Draft = function Draft() {
    const modal = useModal()!

    useEffect(() => modal.guard(() => true, 'Discard the draft?'), [modal.id])

    return (
        <Modal>
            <p>Draft</p>
        </Modal>
    )
}

const settle = () => act(async () => await new Promise((resolve) => setTimeout(resolve)))

const dialogs = () => [...document.querySelectorAll<HTMLElement>('.im-dialog')]

const button = (text: string) => [...document.querySelectorAll<HTMLButtonElement>('button')].find((element) => element.textContent === text)!

const link = (text: string) => [...document.querySelectorAll<HTMLAnchorElement>('a')].find((element) => element.textContent === text)!

const buttonsOf = (dialog: Element) => [...dialog.querySelectorAll('button')].map((element) => element.textContent)

const referenced = (dialog: Element, attribute: string) => document.getElementById(dialog.getAttribute(attribute)!)

const click = (element: Element) => act(async () => void fireEvent.click(element))

const pressEscape = (dialog: Element) => act(async () => void fireEvent(dialog, new Event('cancel', { cancelable: true })))

const clickOutside = (dialog: Element) =>
    act(async () => {
        fireEvent.pointerDown(dialog.querySelector('.im-modal-container')!)
        fireEvent.click(dialog.querySelector('.im-modal-container')!)
    })

describe('confirm and alert', () => {
    it('asks in an alert dialog in the look of the AlertDialog, focuses Cancel, and resolves to true once the user confirms', async () => {
        renderApp()
        let answer!: Promise<boolean>
        await act(async () => void (answer = confirm({ title: 'Delete Ann?', description: 'Her posts go too.' })))
        await settle()
        const [dialog] = dialogs()

        expect(dialog.getAttribute('role')).toBe('alertdialog')
        expect(referenced(dialog, 'aria-labelledby')!.outerHTML).toBe(
            `<h2 id="${stack.modals[0].titleId}" class="im-modal-title text-lg font-semibold">Delete Ann?</h2>`,
        )
        expect(referenced(dialog, 'aria-describedby')!.textContent).toBe('Her posts go too.')
        expect(dialog.querySelector('.im-modal-wrapper')!.className).toContain('sm:max-w-iui-modal-lg')
        expect(dialog.querySelector('.im-close-button')).toBeNull()
        expect(buttonsOf(dialog.querySelector('.im-modal-footer')!)).toEqual(['Cancel', 'Confirm'])
        expect(button('Cancel').className).toContain('im-alert-dialog-cancel')
        expect(button('Confirm').className).toContain('im-alert-dialog-action')
        expect(button('Confirm').className).toContain('bg-iui-modal-foreground')
        expect(document.activeElement).toBe(button('Cancel'))

        await click(button('Confirm'))

        expect(await answer).toBe(true)
        await settle()
        expect(dialogs()).toEqual([])
    })

    it('resolves to false on Cancel, Escape, and a click outside, whatever the config of other modals', async () => {
        putConfig({ type: 'slideover', modal: { closeExplicitly: true, maxWidth: '4xl', fullscreen: true, fullscreenBelow: 'md', sheetBelow: 'lg' } })
        // An alert stays a dialog in the middle of a phone's screen, like the browser's own
        matchScreen(true)
        renderApp()

        const dismissals = [() => click(button('Cancel')), () => pressEscape(dialogs()[0]), () => clickOutside(dialogs()[0])]

        for (const dismiss of dismissals) {
            let answer!: Promise<boolean>
            await act(async () => void (answer = confirm('Delete Ann?')))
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
            await act(async () => void confirm('Delete Ann?'))
            await settle()
            await click(button(text))
            await settle()
        }

        expect(dialogs()).toEqual([])
        expect(router.reload).not.toHaveBeenCalled()
        expect(requests).toEqual([])
    })

    it('makes the action button red for the destructive variant, and gives an alert its button alone, with focus', async () => {
        renderApp()
        await act(async () => void confirm({ title: 'Delete Ann?', confirmText: 'Delete', cancelText: 'Keep', variant: 'destructive' }))
        await settle()

        expect(buttonsOf(dialogs()[0])).toEqual(['Keep', 'Delete'])
        expect(button('Delete').className).toContain('bg-iui-modal-destructive')
        expect(button('Delete').className).not.toContain('bg-iui-modal-foreground')

        act(() => stack.reset())
        await settle()
        putConfig('okText', 'Begrepen')
        let dismissed!: Promise<void>
        await act(async () => void (dismissed = alert({ title: 'Ann was deleted.' })))
        await settle()
        const [dialog] = dialogs()

        expect(dialog.getAttribute('role')).toBe('alertdialog')
        expect(dialog.hasAttribute('aria-describedby')).toBe(false)
        expect(buttonsOf(dialog)).toEqual(['Begrepen'])
        expect(document.activeElement).toBe(button('Begrepen'))

        await click(button('Begrepen'))

        expect(await dismissed).toBeUndefined()
    })

    it('asks before a ModalLink with confirm opens its modal, and leaves it closed when the user cancels', async () => {
        renderApp()
        render(
            <>
                <ModalLink href="/users/1/edit" confirm="Edit Ann?">
                    Edit Ann
                </ModalLink>
                <ModalLink href="/users/2/edit" confirm={{ title: 'Edit Bob?', confirmText: 'Edit' }}>
                    Edit Bob
                </ModalLink>
            </>,
        )

        expect(link('Edit Ann').hasAttribute('confirm')).toBe(false)

        await click(link('Edit Ann'))
        await settle()

        expect(referenced(dialogs()[0], 'aria-labelledby')!.textContent).toBe('Edit Ann?')

        await click(button('Cancel'))
        await settle()

        expect(requests).toEqual([])
        expect(dialogs()).toEqual([])

        respondWith(modalPage('EditUser', '/users/2/edit'))
        await click(link('Edit Bob'))
        await settle()

        expect(requests).toEqual([])

        await click(button('Edit'))
        await settle()

        expect(requests.map((request) => request.url)).toEqual(['/users/2/edit'])
        expect(stack.modals.filter((modal) => modal.isOpen).map((modal) => modal.url)).toEqual(['/users/2/edit'])
        expect(document.body.textContent).toContain('Edit user')
    })

    it('asks guards with the alert dialog above the modal, and keeps the modal open while the user cancels', async () => {
        renderApp()
        respondWith(modalPage('Draft', '/drafts/1'))
        const draft = await open('/drafts/1')
        await settle()

        const dismissals = [() => click(button('Cancel')), () => pressEscape(dialogs()[1]), () => clickOutside(dialogs()[1])]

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

        await click(document.querySelector('.im-close-button')!)
        await settle()
        await click(button('Confirm'))
        await settle()

        expect(await draft.closed).toEqual({ reason: 'close-button', result: undefined })
        expect(dialogs()).toEqual([])
    })

    it('opens the component of the alertDialog config for confirm(), alert(), the confirm prop of ModalLink, and guards', async () => {
        putConfig('alertDialog', function MyAlertDialog({ title, description, actionText, cancelText, variant }: AlertDialogProps) {
            return (
                <HeadlessModal>
                    {({ close, resolve, afterLeave }) => (
                        <div className="my-alert-dialog" data-variant={variant}>
                            <h2>{title}</h2>
                            {description && <p>{description}</p>}
                            {cancelText !== undefined && <button onClick={() => (close(), afterLeave())}>{cancelText}</button>}
                            <button onClick={() => (resolve(true), afterLeave())}>{actionText}</button>
                        </div>
                    )}
                </HeadlessModal>
            )
        })
        renderApp()
        render(
            <ModalLink href="/users/1/edit" confirm="Edit Ann?">
                Edit Ann
            </ModalLink>,
        )
        const custom = () => document.querySelector('.my-alert-dialog')

        let answer!: Promise<boolean>
        await act(async () => void (answer = confirm({ title: 'Delete Ann?', description: 'Her posts go too.', variant: 'destructive' })))
        await settle()

        expect(dialogs()).toEqual([])
        expect(custom()!.outerHTML).toBe(
            '<div class="my-alert-dialog" data-variant="destructive"><h2>Delete Ann?</h2><p>Her posts go too.</p><button>Cancel</button><button>Confirm</button></div>',
        )

        await click(button('Confirm'))

        expect(await answer).toBe(true)

        let dismissed!: Promise<void>
        await act(async () => void (dismissed = alert('Ann was deleted.')))
        await settle()

        expect(buttonsOf(custom()!)).toEqual(['OK'])

        await click(button('OK'))

        expect(await dismissed).toBeUndefined()

        await click(link('Edit Ann'))
        await settle()

        expect(custom()!.querySelector('h2')!.textContent).toBe('Edit Ann?')

        await click(button('Cancel'))
        await settle()

        expect(requests).toEqual([])

        respondWith(modalPage('Draft', '/drafts/1'))
        const draft = await open('/drafts/1')
        await settle()
        await pressEscape(dialogs()[0])
        await settle()

        expect(custom()!.querySelector('h2')!.textContent).toBe('Discard the draft?')

        await click(button('Confirm'))
        await settle()

        expect(await draft.closed).toEqual({ reason: 'escape', result: undefined })
        expect(custom()).toBeNull()
    })
})
