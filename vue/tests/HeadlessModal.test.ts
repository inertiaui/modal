import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, onMounted, ref, watch, watchEffect } from 'vue'

import { putConfig, stack, visitModal, type Modal as ModalInstance } from '../../common'
import { useModal, useModalStack, type HeadlessModalSlotProps, type ModalContext, type ModalRef } from '../src/context'
import HeadlessModal from '../src/HeadlessModal'
import Modal from '../src/Modal'
import { ModalDescription, ModalTitle } from '../src/ModalParts'
import { open, renderApp } from './app'
import { components, modalPage, respondWith, router } from './setup'

/**
 * Closes the modal it's in, and shows its state through a destructured useModal().
 */
const CloseFromHook = defineComponent({
    setup() {
        const { close, index, props } = useModal()!

        return () => h('button', { type: 'button', onClick: close }, `Close ${String(props.value.title)} at ${index.value}`)
    },
})

const text = () => document.body.textContent ?? ''

describe('HeadlessModal', () => {
    it('gives its slot the state, config, methods, and props of the modal', async () => {
        let received = {} as HeadlessModalSlotProps

        components.Headless = defineComponent({
            setup: () => () =>
                h(
                    HeadlessModal,
                    { maxWidth: 'xl' },
                    {
                        default: (slotProps: HeadlessModalSlotProps) => {
                            received = slotProps

                            return h('p', String(slotProps.title))
                        },
                    },
                ),
        })

        renderApp()
        // A page prop named like a slot prop stays under props, as the slot prop wins
        respondWith(modalPage('Headless', '/headless', { title: 'Hello', id: 42 }))
        const modal = await open('/headless')

        expect(text()).toContain('Hello')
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
        expect(received.modalContext.instance).toBe(modal)

        for (const method of ['close', 'afterEnter', 'afterLeave', 'setOpen', 'reload', 'emit', 'getParentModal', 'getChildModal'] as const) {
            expect(typeof received[method]).toBe('function')
        }

        // A headless modal enters once its UI calls afterEnter
        expect(modal.entered).toBe(false)
        received.afterEnter()
        expect(modal.entered).toBe(true)

        // Without a transition of its own, a headless modal leaves once its UI calls afterLeave
        await received.close()
        expect(modal.state).toBe('closing')

        received.afterLeave()
        await flushPromises()
        expect(stack.modals).toEqual([])
    })

    it('gives its slot the ids of the title and description, which ModalTitle and ModalDescription render with', async () => {
        components.HeadlessTitled = defineComponent({
            setup: () => () =>
                h(HeadlessModal, null, {
                    default: ({ titleId, descriptionId }: HeadlessModalSlotProps) =>
                        h('div', { role: 'dialog', 'aria-labelledby': titleId, 'aria-describedby': descriptionId }, [
                            h(ModalTitle, null, () => 'Invite member'),
                            h(ModalDescription, null, () => 'They get an email.'),
                        ]),
                }),
        })

        renderApp()
        respondWith(modalPage('HeadlessTitled', '/headless-titled'))
        const modal = await open('/headless-titled')
        const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!

        expect(dialog.getAttribute('aria-labelledby')).toBe(`${modal.id}-title`)
        expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)!.outerHTML).toBe(
            `<h2 class="im-modal-title text-lg leading-none font-semibold" id="${modal.id}-title">Invite member</h2>`,
        )
        expect(document.getElementById(dialog.getAttribute('aria-describedby')!)!.textContent).toBe('They get an email.')
    })

    it('renders local modals with their props, and useModal() inside them (#203)', async () => {
        const modalRef = ref<ModalRef | null>(null)

        mount(
            defineComponent({
                setup: () => () =>
                    h(Modal, { name: 'confirm', ref: modalRef }, { default: ({ title }: HeadlessModalSlotProps) => [h('p', String(title)), h(CloseFromHook)] }),
            }),
            { attachTo: document.body },
        )

        await visitModal('#confirm', { props: { title: 'Sure?' } })
        await flushPromises()

        expect(text()).toContain('Sure?')
        expect(modalRef.value!.isOpen).toBe(true)
        expect(modalRef.value!.config).toMatchObject({ maxWidth: 'lg' })

        document.querySelector<HTMLElement>('button[type="button"]:not(.im-close-button)')!.click()
        await flushPromises()

        expect(stack.modals).toEqual([])
        expect(text()).not.toContain('Sure?')
    })

    it('resolves the config of useModal() with the props of the Modal, also in the page component around it', async () => {
        const Width = defineComponent({
            setup() {
                const { config } = useModal()!

                return () => h('p', `Child sees ${config.value.maxWidth}`)
            },
        })

        components.Settings = defineComponent({
            setup() {
                const modal = useModal()!
                const wide = ref(false)

                return () =>
                    h(Modal, { slideover: true, maxWidth: wide.value ? '2xl' : 'md' }, () => [
                        h('p', `Page sees ${modal.config.value.slideover ? 'a slideover' : 'a modal'} of ${modal.config.value.maxWidth}`),
                        h(Width),
                        h('button', { type: 'button', class: 'wider', onClick: () => (wide.value = true) }, 'Wider'),
                    ])
            },
        })

        renderApp()
        respondWith(modalPage('Settings', '/settings'))
        await open('/settings')

        expect(text()).toContain('Page sees a slideover of md')
        expect(text()).toContain('Child sees md')

        document.querySelector<HTMLElement>('button.wider')!.click()
        await flushPromises()

        expect(text()).toContain('Page sees a slideover of 2xl')
        expect(text()).toContain('Child sees 2xl')
    })

    it('keeps a useModal() destructured state live as the modal changes', async () => {
        const seen: Record<string, Array<[number, boolean]>> = {}

        const Watcher = defineComponent({
            setup() {
                const { id, index, onTopOfStack } = useModal() as ModalContext
                watchEffect(() => (seen[id] ??= []).push([index.value, onTopOfStack.value]))

                return () => null
            },
        })

        components.Watched = defineComponent({ setup: () => () => h(Modal, null, () => h(Watcher)) })

        renderApp()
        respondWith(modalPage('Watched', '/watched'))
        respondWith(modalPage('Watched', '/watched'))
        const first = await open('/watched')
        const second = await open('/watched')

        await second.close()
        await flushPromises()

        expect(seen[first.id]).toEqual([
            [0, true],
            [0, false],
            [0, true],
        ])
        expect(seen[second.id]).toEqual([
            [1, true],
            [1, false],
        ])
    })

    it("refuses to open a local modal that isn't rendered", async () => {
        const wrapper = mount(() => h(Modal, { name: 'confirm' }, () => 'Sure?'))
        wrapper.unmount()

        await expect(visitModal('#confirm')).rejects.toThrow('has not been registered')
    })

    it('closes a local modal whose component is gone, such as after leaving the page', async () => {
        const wrapper = mount(() => h(Modal, { name: 'confirm' }, () => 'Sure?'), { attachTo: document.body })
        const modal = await visitModal('#confirm')

        wrapper.unmount()
        await flushPromises()

        expect(modal.state).toBe('closed')
        expect(stack.modals).toEqual([])
    })

    it('listens to emitted events, and emits the lifecycle events', async () => {
        const events: string[] = []
        const log = (event: string) => () => events.push(event)

        components.Parent = defineComponent({
            setup: () => () =>
                h(
                    Modal,
                    {
                        onUserSaved: (name: string) => events.push(`saved ${name}`),
                        onSuccess: log('success'),
                        onBlur: log('blur'),
                        onFocus: log('focus'),
                        onClose: log('close'),
                        onAfterEnter: log('after-enter'),
                        onAfterLeave: log('after-leave'),
                    },
                    () => 'Parent',
                ),
        })

        components.Child = defineComponent({
            setup: () => () =>
                h(Modal, null, {
                    default: ({ getParentModal }: HeadlessModalSlotProps) =>
                        h('button', { class: 'save', onClick: () => getParentModal()!.emit('userSaved', 'Ann') }, 'Save'),
                }),
        })

        renderApp()
        respondWith(modalPage('Parent', '/parent'))
        respondWith(modalPage('Child', '/child'))
        const parent = await open('/parent')
        const child = await open('/child')

        document.querySelector<HTMLElement>('.save')!.click()
        await child.close()
        await flushPromises()
        await parent.close()
        await flushPromises()

        expect(events).toEqual(['success', 'after-enter', 'blur', 'saved Ann', 'focus', 'close', 'after-leave'])
    })

    it('does not emit focus on a modal that closes together with the modal stacked on it', async () => {
        const events: string[] = []

        components.Parent = defineComponent({
            setup: () => () => h(Modal, { onFocus: () => events.push('focus'), onClose: () => events.push('close') }, () => 'Parent'),
        })
        components.Child = defineComponent({ setup: () => () => h(Modal, null, () => 'Child') })

        renderApp()
        respondWith(modalPage('Parent', '/parent'))
        respondWith(modalPage('Child', '/child'))
        await open('/parent')
        await open('/child')

        await stack.closeAll('server', { force: true })
        await flushPromises()

        expect(events).toEqual(['close'])
    })

    it('gives the URL of the page beneath the modals with the stack, and null while the stack is empty', async () => {
        const { stack: modals, baseUrl } = useModalStack()
        const seen: Array<[number, string | null]> = []
        const stop = watch([modals, baseUrl], ([current, url]) => void seen.push([current.length, url]), { flush: 'sync' })
        mount(() => h(Modal, { name: 'first' }, () => 'First'), { attachTo: document.body })

        expect(baseUrl.value).toBeNull()

        const modal = await open('#first')
        expect(baseUrl.value).toBe('/users')

        // A redirect back with another query string, while the modal stays open
        stack.baseUrl = '/users?page=2'
        expect([modals.value.length, baseUrl.value]).toEqual([1, '/users?page=2'])

        await modal.close()
        await flushPromises()
        expect([modals.value.length, baseUrl.value]).toEqual([0, null])

        // Also not while the first modal opens, as the engine remembers the base URL before it adds the modal
        expect(seen.filter(([length, url]) => length === 0 && url !== null)).toEqual([])
        stop()
    })

    it('renders a local modal opened twice as two modals, each with its own slot', async () => {
        let count = 0
        let closeAll: (force?: boolean) => Promise<boolean> = async () => true
        const sizes: number[] = []

        const Count = defineComponent({
            setup() {
                const modals = useModalStack()
                closeAll = modals.closeAll
                watchEffect(() => sizes.push(modals.stack.value.length))

                return () => null
            },
        })

        const Counter = defineComponent({
            setup() {
                const value = ++count

                return () => h('p', { class: 'counter' }, `First ${value}`)
            },
        })

        mount(() => [h(Count), h(Modal, { name: 'first' }, () => h(Counter))], { attachTo: document.body })

        await visitModal('#first')
        await visitModal('#first')
        await flushPromises()

        expect([...document.querySelectorAll('.counter')].map((element) => element.textContent)).toEqual(['First 1', 'First 2'])
        expect(sizes[sizes.length - 1]).toBe(2)

        await closeAll()
        await flushPromises()
        expect(sizes[sizes.length - 1]).toBe(0)
        expect(document.querySelectorAll('.counter')).toHaveLength(0)
    })

    it('gives its slot the loading state of an instant modal, from a loading component of the config', async () => {
        const states: boolean[] = []

        putConfig(
            'loading',
            defineComponent({
                render: () => h(HeadlessModal, null, { default: ({ loading }: HeadlessModalSlotProps) => (states.push(loading), h('p', 'Loading headless')) }),
            }),
        )
        components.Headless = defineComponent({
            render: () => h(HeadlessModal, null, { default: ({ loading }: HeadlessModalSlotProps) => (states.push(loading), h('p', 'Loaded headless')) }),
        })

        renderApp()
        respondWith(modalPage('Headless', '/headless'))
        await open('/headless', { instant: true })

        expect(text()).toContain('Loaded headless')
        expect(states[0]).toBe(true)
        expect(states[states.length - 1]).toBe(false)
    })

    it('keeps the guard of a kept local modal between opens, and removes it once its component unmounts', async () => {
        const confirm = vi.fn(() => false)
        putConfig('confirm', confirm)
        const unloadIsPrevented = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))
        let dirty = false

        const Guarded = defineComponent({
            setup() {
                useModal()!.guard(() => dirty)

                return () => h('p', 'Draft')
            },
        })

        const wrapper = mount(() => h(Modal, { name: 'draft', keepMounted: true }, () => h(Guarded)), { attachTo: document.body })

        const modal = await open('#draft')
        await modal.close('escape')
        await flushPromises()
        expect(modal.state).toBe('closed')

        await open('#draft')
        dirty = true

        expect(await modal.close('escape')).toBe(false)
        expect(confirm).toHaveBeenCalledOnce()
        expect(unloadIsPrevented()).toBe(true)

        wrapper.unmount()
        await flushPromises()

        expect(modal.isOpen).toBe(false)
        expect(unloadIsPrevented()).toBe(false)
    })

    it('gives a kept local modal the config of the visit that opens it again (#320)', async () => {
        let received = {} as HeadlessModalSlotProps
        let context = {} as ModalContext

        const Filters = defineComponent({
            setup() {
                context = useModal()!

                return () => h('p', 'Filters')
            },
        })

        mount(
            () =>
                h(
                    HeadlessModal,
                    { name: 'filters', keepMounted: true, maxWidth: 'xl' },
                    { default: (slotProps: HeadlessModalSlotProps) => ((received = slotProps), h(Filters)) },
                ),
            { attachTo: document.body },
        )

        const reopen = async (options = {}) => {
            await received.close()
            received.afterLeave()

            return open('#filters', options)
        }

        const modal = await open('#filters')
        expect(received.config).toMatchObject({ maxWidth: 'xl', closeButton: true })

        expect(await reopen({ config: { maxWidth: 'sm', closeButton: false } })).toBe(modal)
        expect(received.config).toMatchObject({ maxWidth: 'sm', closeButton: false })
        expect(context.config.value).toMatchObject({ maxWidth: 'sm', closeButton: false })

        // Without options, it has those of the component again
        await reopen()
        expect(received.config).toMatchObject({ maxWidth: 'xl', closeButton: true })
        expect(context.config.value).toMatchObject({ maxWidth: 'xl', closeButton: true })
    })

    it('reloads the page beneath with its reloadOnClose prop when a component inside closes the modal as it mounts (#329)', async () => {
        const CloseOnMount = defineComponent({
            setup() {
                const modal = useModal()!

                onMounted(() => void modal.close())

                return () => null
            },
        })

        renderApp()
        await open(defineComponent({ render: () => h(HeadlessModal, { reloadOnClose: { only: ['users'] } }, () => h(CloseOnMount)) }))

        expect(router.reload).toHaveBeenCalledOnce()
        expect(router.reload).toHaveBeenCalledWith({ only: ['users'] })
    })

    it('reloads with the reloadOnClose of the visit that opens a kept local modal again, also when it closes as it opens (#329)', async () => {
        let closeOnOpen = false
        let modal: ModalInstance | null = null

        mount(HeadlessModal, { props: { name: 'filters', keepMounted: true, onSuccess: () => closeOnOpen && void modal?.close() } })

        modal = await open('#filters', { config: { reloadOnClose: { only: ['users'] } } })
        await modal.close()
        modal.afterLeave()
        await flushPromises()
        router.reload.mockClear()

        closeOnOpen = true
        await open('#filters', { config: { reloadOnClose: { only: ['filters'] } } })

        expect(router.reload).toHaveBeenCalledOnce()
        expect(router.reload).toHaveBeenCalledWith({ only: ['filters'] })
    })
})
