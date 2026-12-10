import { defineComponent, h, markRaw, type Component, type VNodeChild } from 'vue'

import Modal from './Modal'

/**
 * The default content of the loading panel: a few lines that pulse while the page loads.
 */
export const LoadingSkeleton = /* @__PURE__ */ markRaw(
    defineComponent({
        name: 'ModalLoadingSkeleton',
        render: () =>
            h('div', { class: 'im-loading animate-pulse space-y-3', role: 'status', 'aria-live': 'polite' }, [
                h('div', { class: 'bg-iui-modal-foreground/10 h-5 w-1/3 rounded-sm' }),
                h('div', { class: 'bg-iui-modal-foreground/10 h-4 w-full rounded-sm' }),
                h('div', { class: 'bg-iui-modal-foreground/10 h-4 w-5/6 rounded-sm' }),
                h('div', { class: 'bg-iui-modal-foreground/10 h-4 w-2/3 rounded-sm' }),
                h('span', { class: 'sr-only' }, 'Loading'),
            ]),
    }),
)

/**
 * A loading component with the given content inside the styled modal.
 */
export function loadingWith(content: () => VNodeChild): Component {
    return markRaw(
        defineComponent({
            name: 'ModalLoading',
            render: () => h(Modal as Component, null, { default: content }),
        }),
    )
}

/**
 * What an instant modal renders while it waits for its page: the styled
 * modal, with the config of the link or visit, around the skeleton.
 */
export default /* @__PURE__ */ loadingWith(() => h(LoadingSkeleton))
