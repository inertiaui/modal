import { App } from '@inertiajs/vue3'
import { flushPromises, mount } from '@vue/test-utils'
import { onTestFinished } from 'vitest'
import { defineComponent, h, type Component } from 'vue'

import { visitModal, type Modal, type VisitOptions } from '../../common'
import { ModalRoot } from '../src/ModalRoot'
import { components, page } from './setup'

const Users = defineComponent({ name: 'Users', render: () => h('h1', 'Users') })

/**
 * Mount the app with the modal stack, on the users page, and any other components beside it.
 */
export function renderApp(...siblings: Array<() => unknown>) {
    return mount(
        defineComponent({
            render: () => [
                h(ModalRoot, null, () =>
                    h(App as Component, {
                        initialPage: page('Users', '/users'),
                        initialComponent: Users,
                        resolveComponent: (name: string) => components[name] ?? Users,
                    }),
                ),
                ...siblings.map((sibling) => sibling()),
            ],
        }),
        { attachTo: document.body },
    )
}

export async function open(href: string | object, options: VisitOptions = {}): Promise<Modal> {
    const modal = await visitModal(href, options)
    await flushPromises()

    return modal
}

/**
 * Let pending requests, timers, and renders finish.
 */
export async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve))
    await flushPromises()
}

export const dialogs = () => [...document.querySelectorAll<HTMLElement>('.im-dialog')]

/**
 * Press, release, and click like a pointer: the click lands on the element,
 * and the pointer can go down and up on others, such as when selecting text.
 */
export function clickOn(element: Element, pressOn: Element = element, releaseOn: Element = element): void {
    pressOn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    releaseOn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
}

/**
 * Match the width queries of sheets as on a phone, or not, and return a function that turns the screen.
 */
export function matchScreen(narrow: boolean) {
    const original = window.matchMedia
    const listeners = new Set<() => void>()

    window.matchMedia = ((query: string) => ({
        get matches() {
            return query.includes('width') ? narrow : query.includes('reduce')
        },
        media: query,
        addEventListener: (_: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    })) as never
    onTestFinished(() => {
        window.matchMedia = original
    })

    return (value: boolean) => {
        narrow = value
        listeners.forEach((listener) => listener())
    }
}
