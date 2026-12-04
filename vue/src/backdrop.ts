import { computed, h, reactive, Teleport, Transition, type VNode } from 'vue'

import { getConfig } from '../../common'

/**
 * The open blocking modals that show the backdrop. The whole stack shares
 * one backdrop, beneath the modals.
 */
const owners = reactive(new Set<string>())
const removals = new Map<string, ReturnType<typeof setTimeout>>()

const visible = computed(() => owners.size > 0)

export function toggleBackdrop(id: string, show: boolean): void {
    clearTimeout(removals.get(id))
    removals.delete(id)

    if (show) {
        owners.add(id)

        return
    }

    // Wait a moment, so a modal that replaces this one keeps the backdrop instead of fading it out and in again
    removals.set(
        id,
        setTimeout(() => {
            removals.delete(id)
            owners.delete(id)
        }),
    )
}

export function renderBackdrop(): VNode {
    return h(Teleport, { to: (getConfig('portal') as string | HTMLElement | null) ?? 'body' }, [
        h(
            Transition,
            {
                enterActiveClass: 'transition-opacity duration-150 ease-out',
                enterFromClass: 'opacity-0',
                leaveActiveClass: 'transition-opacity duration-150 ease-in',
                leaveToClass: 'opacity-0',
            },
            () => (visible.value ? h('div', { class: 'im-backdrop bg-iui-modal-backdrop fixed inset-0 z-50', 'aria-hidden': 'true' }) : null),
        ),
    ])
}
