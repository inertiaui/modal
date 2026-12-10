<script lang="ts">
import type { Modal } from '../../common'

/**
 * The mounted dialogs, so a modal that opens beneath others, such as the page
 * beneath a direct visit, can move them back above it.
 */
const mountedDialogs = new Map<Modal, () => void>()

/**
 * The modals a dialog showed, so the dialog of an instant modal's page, which
 * replaces its loading panel, shows without playing the entrance again.
 */
const shownModals = new WeakSet<Modal>()

const focusableSelector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(', ')
</script>

<script setup lang="ts">
import { animate, cancelAnimations, createDialogController, observeMediaQuery, prefersReducedMotion, supportsWebAnimations } from '@inertiaui/vanilla'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useSlots, watch } from 'vue'

import { dismiss, focusAfterLeave, focusTarget, getConfig, stack } from '../../common'
import { cn, panelClasses } from '../../common/classes'
import { motion, untilHidden } from '../../common/motion'
import { sheetClasses, sheetQuery } from '../../common/sheet'
import { trackPanel } from '../../common/stackLayout'
import { createSwipe, swipeEdge, swipeExit } from '../../common/swipe'
import { toggleBackdrop } from './backdrop'
import CloseButton from './CloseButton.vue'
import { useStackVersion, type InternalModalContext } from './context'
import { ModalDescription, ModalFooter, ModalHeader, ModalTitle } from './ModalParts'
import { fullscreenClass, isVertical, maxWidthClass, positionClass } from './styles'

const props = defineProps<{ context: InternalModalContext; title?: string; description?: string }>()
const slots = useSlots()

const context = props.context
const modal = context.instance
const config = context.config
const slideover = computed(() => config.value.slideover)
const type = computed(() => (slideover.value ? 'slideover' : 'modal'))
const inside = computed(() => config.value.scroll === 'inside')

// Below its sheetBelow breakpoint, the modal shows as a bottom sheet, which spans the screen like a slideover at the bottom
const sheet = ref(false)
let stopSheet = () => {}

watch(
    () => sheetQuery(config.value),
    (query) => {
        stopSheet()
        sheet.value = false
        stopSheet = query ? observeMediaQuery(query, (matches) => (sheet.value = matches)) : () => {}
    },
    { immediate: true },
)

const spans = computed(() => slideover.value || sheet.value)
const position = computed(() => (sheet.value ? 'bottom' : config.value.position))
// A slideover at the top or bottom spans the width of the screen, and takes its height from its content
const vertical = computed(() => spans.value && isVertical(position.value))
const fullscreen = computed(() => fullscreenClass(config.value.fullscreen, config.value.fullscreenBelow))
const version = useStackVersion()
const labelledBy = computed(() => (version.value, modal.labelledBy ?? undefined))
const describedBy = computed(() => (version.value, modal.describedBy ?? undefined))

// The header, title, and footer go in their own parts of the panel, around the body, which scrolls on its own inside
const hasHeader = () => Boolean(props.title || props.description || slots.header)
const hasParts = () => inside.value || hasHeader() || Boolean(slots.footer)

// Whether the modal blocks the page beneath it, which can't change while it's open, only when a kept modal opens again
const blocking = ref(config.value.blocking)

const portalTarget = computed(() => {
    const portal = config.value.portal

    return typeof portal === 'string' ? (document.querySelector<HTMLElement>(portal) ?? document.body) : portal
})

const dialogEl = shallowRef<HTMLElement | null>(null)
const wrapperEl = shallowRef<HTMLElement | null>(null)
const panelEl = shallowRef<HTMLElement | null>(null)
// The content renders once the dialog is open, so autofocus and focus() in onMounted work inside a native dialog
const ready = ref(false)
const entered = ref(false)

const controller = createDialogController({
    dialog: () => dialogEl.value,
    panel: () => panelEl.value,
    // Feature detection decides, unless the config asks for the div dialog
    native: getConfig('useNativeDialog') === false ? false : undefined,
    get modal() {
        return blocking.value
    },
    // Focus the autofocus control in a div dialog, like focusInitialElement() does
    preferAutofocus: true,
    // A second Escape closes the modal beneath while the one on top plays its leave transition
    acceptEscapeDuringChildLeave: true,
    // Typing continues in the field that takes focus back once a click closed the modal above it
    restoreInputCaret: true,
    // The backdrop also covers the scrollbar the scroll lock removes, while the page keeps its width
    fullWidthBackdrop: true,
    onCancel,
    onOpenChange: (open) => !open && leave(),
    transition,
})

const native = controller.native

let transitions = 0
let untrackPanel = () => {}
let stopSwipe = () => {}
// A modal that doesn't block leaves focus alone once the user moved it to the page
let returnsFocus = true
// A div dialog that opened beneath others mounts once it's on top, without playing its entrance again
let deferred = false
let quiet = false
let unmounting = false

async function transition(visible: boolean): Promise<void> {
    const wrapper = wrapperEl.value
    const run = ++transitions
    // A swipe that closed the modal leaves it where the user let go
    const swiped = wrapper && !visible ? swipeExit(wrapper, panelEl.value ?? wrapper) : null

    entered.value = false

    if (wrapper && supportsWebAnimations()) {
        cancelAnimations(wrapper)

        if (!prefersReducedMotion() && !quiet) {
            const { keyframes, duration, easing } =
                swiped ?? motion(panelEl.value ?? wrapper, spans.value, position.value, visible, modal.getParentModal() !== null)

            // Leave no transform behind once it's in, as that would trap fixed elements in the panel
            const animation = animate(wrapper, keyframes, { duration, easing, fill: visible ? 'none' : 'forwards' })

            await (visible ? animation : untilHidden(wrapper, animation))
        }
    }

    quiet = false

    if (!visible) {
        // Close top first, so each dialog returns focus to the one beneath it
        await afterModalsAbove()
    } else if (run === transitions && modal.isOpen) {
        entered.value = true
        modal.afterEnter()
    }
}

function afterModalsAbove(): Promise<void> {
    return new Promise((resolve) => {
        const closingAbove = () => stack.modals.slice(stack.modals.indexOf(modal) + 1).some((above) => above.state === 'closing')
        let unsubscribe = () => {}

        const check = () => {
            if (!closingAbove()) {
                unsubscribe()
                resolve()
            }
        }

        unsubscribe = stack.subscribe(check)
        check()
    })
}

/**
 * Focus the initialFocus element, or the panel's first control, unless focus
 * is already inside, such as on a field a component focused. An element with
 * autofocus wins (#293).
 */
function focusInitialElement(): void {
    const panel = panelEl.value
    const target = panel && focusTarget(config.value.initialFocus, panel)

    target?.focus({ preventScroll: true })

    const active = panel?.ownerDocument.activeElement

    if (!panel || (active !== panel && panel.contains(active ?? null))) {
        return
    }

    const element = panel.querySelector<HTMLElement>('[autofocus]') ?? panel.querySelector<HTMLElement>(focusableSelector) ?? panel

    element.focus({ preventScroll: true })
}

function onCancel(): void {
    if (modal.onTopOfStack || !blocking.value) {
        dismiss(modal, 'escape', config.value, panelEl.value)
    }
}

/**
 * Remove the modal from the stack once the dialog closed, and focus the finalFocus element.
 */
function leave(): void {
    const focus = focusAfterLeave(modal, returnsFocus ? config.value.finalFocus : null)

    context.afterLeave()
    focus()
}

function isInside(target: EventTarget | null): boolean {
    if (!(target instanceof Node)) {
        return false
    }

    const element = target instanceof Element ? target : target.parentElement

    return Boolean(panelEl.value?.contains(target) || modal.portalContainer?.contains(target) || element?.closest('[data-inertiaui-portal]'))
}

// An outside click closes the modal only when it starts and ends outside the panel (#207)
let pressedOutside = false
let releasedOutside = false

function onPointerdown(event: PointerEvent): void {
    pressedOutside = !isInside(event.target)
}

function onPointerup(event: PointerEvent): void {
    releasedOutside = !isInside(event.target)
}

function onClick(event: MouseEvent): void {
    // Pressed outside and released inside, the click lands on the dialog around the panel
    const outside = pressedOutside && releasedOutside && !isInside(event.target)

    pressedOutside = releasedOutside = false

    if (outside && blocking.value && modal.isOpen && modal.onTopOfStack) {
        dismiss(modal, 'outside', config.value, panelEl.value)
    }
}

function onNativeClose(): void {
    const dialog = dialogEl.value as HTMLDialogElement | null

    if (unmounting || !dialog?.isConnected || dialog.open || !blocking.value || !modal.isOpen || !controller.isOpen) {
        return
    }

    // The browser closed the dialog without a cancel event it lets the page cancel, such as on
    // Escape before any interaction with the page. Keep it open until the modal decides.
    dialog.showModal()
    onCancel()
}

/**
 * Move a native dialog back to the top of the top layer.
 */
function raise(): void {
    const dialog = dialogEl.value as HTMLDialogElement | null

    if (native && blocking.value && dialog?.open) {
        dialog.close()
        dialog.showModal()

        if (modal.onTopOfStack) {
            focusInitialElement()
        }
    }
}

function setPortalContainer(element: unknown): void {
    if (element instanceof HTMLElement && modal.portalContainer !== element) {
        modal.portalContainer = element
        stack.notify()
    }
}

onMounted(() => {
    if (!modal.isOpen) {
        context.afterLeave()

        return
    }

    if (blocking.value) {
        toggleBackdrop(modal.id, true)
    }

    controller.open()

    quiet = shownModals.has(modal)
    shownModals.add(modal)

    const opensBeneath = blocking.value && !modal.onTopOfStack

    if (opensBeneath && !native) {
        // A div dialog beneath others waits until it's on top, so it doesn't make them inert
        deferred = true
        transition(true)
    } else {
        controller.mount()
    }

    mountedDialogs.set(modal, raise)
    untrackPanel = trackPanel(modal, panelEl.value!, slideover.value)
    stopSwipe = createSwipe({
        modal,
        panel: panelEl.value!,
        wrapper: wrapperEl.value!,
        edge: () => swipeEdge(config.value, sheet.value),
        options: () => config.value,
    })

    if (opensBeneath) {
        stack.modals.slice(stack.modals.indexOf(modal) + 1).forEach((above) => mountedDialogs.get(above)?.())
    }

    ready.value = true
    nextTick(() => modal.isOpen && (modal.onTopOfStack || !blocking.value) && focusInitialElement())
})

watch(context.onTopOfStack, (onTop) => {
    if (onTop && deferred && controller.isOpen) {
        deferred = false
        quiet = true
        controller.mount()
        nextTick(focusInitialElement)
    }
})

watch(context.isOpen, (open) => {
    if (!open) {
        returnsFocus = blocking.value || Boolean(dialogEl.value?.contains(document.activeElement))
        toggleBackdrop(modal.id, false)
        controller.close()
    }
})

// A kept local modal opens again in the dialog that stayed mounted, once it's no longer hidden
watch(
    context.isOpen,
    (open) => {
        if (open && !controller.isOpen) {
            blocking.value = config.value.blocking

            if (blocking.value) {
                toggleBackdrop(modal.id, true)
            }

            controller.open()
            controller.mount()
            nextTick(() => modal.isOpen && (modal.onTopOfStack || !blocking.value) && focusInitialElement())
        }
    },
    { flush: 'post' },
)

onBeforeUnmount(() => {
    // Such as the loading panel of an instant modal, which the dialog of its page replaces while it's open
    unmounting = true
    untrackPanel()
    stopSwipe()
    stopSheet()
    controller.cleanup()
    toggleBackdrop(modal.id, false)
    mountedDialogs.delete(modal)
})
</script>

<template>
    <Teleport :to="portalTarget">
        <component
            :is="native ? 'dialog' : 'div'"
            ref="dialogEl"
            :role="native && config.role === 'dialog' ? undefined : config.role"
            :aria-modal="!native && blocking ? 'true' : undefined"
            :aria-labelledby="labelledBy"
            :aria-describedby="describedBy"
            :class="[
                `im-dialog im-${type}-dialog fixed inset-0 z-50 m-0 size-full max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 text-inherit outline-none backdrop:bg-transparent`,
                !blocking && 'pointer-events-none',
            ]"
            :style="{ zIndex: 50 + Math.max(context.index.value, 0) }"
            :data-inertiaui-modal-id="modal.id"
            :data-inertiaui-modal-index="context.index.value"
            :hidden="!context.shouldRender.value"
            @pointerdown="onPointerdown"
            @pointerup="onPointerup"
            @click="onClick"
            @close="onNativeClose"
        >
            <div
                :class="[
                    slideover
                        ? 'im-slideover-container fixed inset-0 overflow-x-hidden overflow-y-auto'
                        : ['im-modal-container fixed inset-0 overflow-y-auto', !sheet && 'p-4'],
                    fullscreen.container,
                ]"
            >
                <div :class="[`im-${type}-positioner flex`, inside || sheet ? 'h-full' : 'min-h-full', positionClass(spans, position)]">
                    <div
                        ref="wrapperEl"
                        :class="[
                            `im-${type}-wrapper`,
                            spans ? (vertical ? 'flex w-full' : 'flex w-3/4') : 'w-full',
                            inside && !spans && 'flex max-h-full flex-col',
                            sheet ? sheetClasses.wrapper : inside && vertical && 'max-h-(--iui-modal-slideover-max-height)',
                            !vertical && maxWidthClass(config.maxWidth, slideover ? 'sm' : 'lg'),
                            fullscreen.wrapper,
                            !blocking && 'pointer-events-auto',
                        ]"
                    >
                        <div
                            ref="panelEl"
                            tabindex="-1"
                            :class="
                                cn(
                                    `im-${type}-content relative outline-none`,
                                    spans && 'w-full',
                                    hasParts() ? 'flex min-h-0 flex-col gap-4' : sheet && 'overflow-y-auto',
                                    panelClasses[type],
                                    fullscreen.panel,
                                    sheet && sheetClasses.panel,
                                    config.partClasses.panel,
                                )
                            "
                            :data-position="position"
                            :data-sheet="sheet ? '' : undefined"
                            :data-state="context.isOpen.value ? 'open' : 'closed'"
                            :data-stack="config.stack"
                            :data-inertiaui-modal-entered="entered"
                        >
                            <div v-if="sheet && config.swipeToClose" :class="cn(sheetClasses.handle, config.partClasses.sheetHandle)" aria-hidden="true" />

                            <template v-if="ready">
                                <template v-if="hasParts()">
                                    <ModalHeader v-if="hasHeader()" class="shrink-0">
                                        <ModalTitle v-if="title">{{ title }}</ModalTitle>
                                        <ModalDescription v-if="description">{{ description }}</ModalDescription>
                                        <slot name="header" />
                                    </ModalHeader>

                                    <!-- The negative margin and padding leave room for the focus rings of fields at its edges -->
                                    <div
                                        v-if="slots.default"
                                        :class="
                                            cn(`im-${type}-body`, (inside || sheet) && '-m-1 min-h-0 flex-auto overflow-y-auto p-1', config.partClasses.body)
                                        "
                                    >
                                        <slot />
                                    </div>

                                    <ModalFooter v-if="slots.footer" class="shrink-0">
                                        <slot name="footer" />
                                    </ModalFooter>
                                </template>

                                <slot v-else />

                                <CloseButton v-if="config.closeButton" :part-class="config.partClasses.closeButton" @click="modal.close('close-button')" />
                            </template>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Popovers portaled here render above the dialog, also in the top layer of a native dialog (#213) -->
            <div :ref="setPortalContainer" class="im-modal-portal" :class="!blocking && 'pointer-events-auto'" />
        </component>
    </Teleport>
</template>
