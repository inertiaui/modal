import {
    computed,
    defineComponent,
    getCurrentInstance,
    h,
    inject,
    markRaw,
    onBeforeUnmount,
    onMounted,
    reactive,
    type Component,
    type SlotsType,
    type VNodeChild,
    watch,
} from 'vue'

import { stack, trackBlockingModal, trackReloadOnClose, type ClosePreventedEvent, type ModalCloseEvent } from '../../common'
import { contextFor, exposeFor, modalKey, modalListeners, useStackVersion, watchModal, type HeadlessModalSlotProps, type InternalModalContext } from './context'
import ModalScope from './ModalScope'
import { modalOptionProps, modalOptions } from './props'

/**
 * The components that declare each local modal, by name. The last one
 * mounted renders its modals, so a name declared twice doesn't render twice.
 */
const declarations = reactive(new Map<string, object[]>())

export default defineComponent({
    name: 'HeadlessModal',
    inheritAttrs: false,
    props: {
        /** Declares a local modal, opened with visitModal('#name') or a ModalLink to #name. */
        name: String,
        /** Keeps the content of a local modal mounted, and hidden, while it's closed. */
        keepMounted: { type: Boolean, default: false },
        ...modalOptionProps,
    },
    emits: ['focus', 'blur', 'close', 'close-prevented', 'success', 'after-enter', 'after-leave'],
    slots: Object as SlotsType<{ default?: (props: HeadlessModalSlotProps) => VNodeChild }>,
    setup(props, { slots, attrs, emit, expose }) {
        const events = {
            onFocus: () => emit('focus'),
            onBlur: () => emit('blur'),
            onClose: (event: ModalCloseEvent) => emit('close', event),
            onClosePrevented: (event: ClosePreventedEvent) => emit('close-prevented', event),
            onSuccess: () => emit('success'),
            onAfterEnter: () => emit('after-enter'),
            onAfterLeave: () => emit('after-leave'),
        }

        if (props.name) {
            // A local modal: render each open modal with this name, with its own context
            const name = props.name
            const self = getCurrentInstance()!.type as Component
            const declaration = markRaw({})
            const version = useStackVersion()
            let unregister: (() => void) | null = null

            onMounted(() => {
                unregister = stack.registerLocalModal(name, { keepMounted: props.keepMounted })
                declarations.set(name, [...(declarations.get(name) ?? []), declaration])
            })

            onBeforeUnmount(() => {
                declarations.set(
                    name,
                    (declarations.get(name) ?? []).filter((other) => other !== declaration),
                )
                unregister?.()

                if (!stack.hasLocalModal(name)) {
                    stack.modals
                        .filter((modal) => modal.name === name && modal.isOpen)
                        .forEach((modal) => modal.close('navigation', { force: true, immediate: true }))
                }
            })

            const modals = computed(() => {
                version.value
                const declared = declarations.get(name) ?? []
                // A kept modal opens as the same modal each time, and renders while it's closed
                const kept = stack.keptModal(name)

                if (declared[declared.length - 1] !== declaration) {
                    return []
                }

                return kept ? [kept] : stack.modals.filter((modal) => modal.name === name && modal.shouldRender)
            })

            expose(exposeFor(() => (modals.value.length ? contextFor(modals.value[modals.value.length - 1]) : null)))

            return () =>
                modals.value.map((modal) => h(ModalScope, { key: modal.id, modal }, () => h(self, { ...modalOptions(props), ...attrs, ...events }, slots)))
        }

        const context = inject(modalKey, null) as InternalModalContext | null

        expose(exposeFor(() => context))

        if (!context) {
            return () => null
        }

        const modal = context.instance
        let cleanups: Array<() => void> = []

        context.declared.value = () => modalOptions(props)

        onMounted(() => {
            // The component plays the leave transition, and calls afterLeave() once it's done
            modal.mounted = true

            // The blocking option of each opening, which a kept modal can change when it opens again
            let untrackBlocking = () => {}
            const trackBlocking = () => {
                untrackBlocking()
                untrackBlocking = context.config.value.blocking ? trackBlockingModal(modal) : () => {}
            }

            trackBlocking()

            cleanups = [
                ...Object.entries(modalListeners(attrs)).map(([event, listener]) => modal.on(event, listener)),
                modal.on('close-prevented', events.onClosePrevented),
                watchModal(modal, {
                    open: events.onSuccess,
                    focus: events.onFocus,
                    blur: events.onBlur,
                    close: events.onClose,
                    afterEnter: events.onAfterEnter,
                    afterLeave: events.onAfterLeave,
                }),
                watch(context.isOpen, (open) => {
                    if (open) {
                        trackBlocking()
                    }
                }),
                watch(
                    () => context.config.value.reloadOnClose,
                    (option, _, onCleanup) => onCleanup(trackReloadOnClose(modal, option)),
                    { immediate: true },
                ),
                () => untrackBlocking(),
            ]

            if (modal.isOpen) {
                emit('success')
            }
        })

        onBeforeUnmount(() => {
            cleanups.forEach((cleanup) => cleanup())
            modal.mounted = false

            if (modal.state === 'closing') {
                modal.afterLeave()
            }
        })

        return () =>
            context.shouldRender.value || modal.keepMounted
                ? slots.default?.({
                      // Page props may share a name with the slot props below, which win, so they're also under props
                      ...context.props.value,
                      props: context.props.value,
                      id: context.id,
                      index: context.index.value,
                      isOpen: context.isOpen.value,
                      onTopOfStack: context.onTopOfStack.value,
                      shouldRender: context.shouldRender.value,
                      loading: context.loading.value,
                      config: context.config.value,
                      modalContext: context,
                      afterEnter: context.afterEnter,
                      afterLeave: context.afterLeave,
                      close: context.close,
                      resolve: context.resolve,
                      emit: context.emit,
                      getChildModal: context.getChildModal,
                      getParentModal: context.getParentModal,
                      reload: context.reload,
                      setOpen: context.setOpen,
                      titleId: context.titleId,
                      descriptionId: context.descriptionId,
                  })
                : null
    },
})
