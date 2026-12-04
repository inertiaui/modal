import { beforeEach, describe, expect, it } from 'vitest'

import { Modal, stack } from '../stack'
import type { BeforeCloseEvent } from '../types'

const open = (options: ConstructorParameters<typeof Modal>[0] = {}) => stack.add(new Modal(options))

describe('the modal stack', () => {
    beforeEach(() => stack.reset())

    it('removes a closed modal at once when nothing renders its transition', async () => {
        const modal = open()

        expect(await modal.close()).toBe(true)
        expect(modal.state).toBe('closed')
        expect(stack.modals).toEqual([])
    })

    it('keeps a rendered modal in the stack until its leave transition ends', () => {
        const modal = open()
        modal.mounted = true

        modal.close()

        expect(modal.state).toBe('closing')
        expect(stack.modals).toEqual([modal])
        expect(stack.top()).toBeNull()

        modal.afterLeave()

        expect(modal.state).toBe('closed')
        expect(stack.modals).toEqual([])
    })

    it('changes state before close() returns when no callback is async', () => {
        const modal = open()

        modal.close()

        expect(modal.state).toBe('closed')
    })

    it('closes the modals stacked on a modal first, top first', async () => {
        const closed: string[] = []
        const first = open({ onClose: () => closed.push('first') })
        open({ onClose: () => closed.push('second') })
        open({ onClose: () => closed.push('third') })

        await first.close()

        expect(closed).toEqual(['third', 'second', 'first'])
        expect(stack.modals).toEqual([])
    })

    it('keeps a modal open when beforeClose returns false or cancels', async () => {
        const returnsFalse = open({ beforeClose: () => false })
        const cancels = open({ beforeClose: ({ cancel }) => cancel() })

        expect(await cancels.close('escape')).toBe(false)
        expect(cancels.isOpen).toBe(true)

        cancels.onBeforeClose(() => true)
        expect(await returnsFalse.close()).toBe(false)
        expect(returnsFalse.isOpen).toBe(true)
    })

    it('waits for an async beforeClose', async () => {
        let allow: (value: boolean) => void = () => {}
        const modal = open({ beforeClose: () => new Promise<boolean>((resolve) => (allow = resolve)) })

        const closing = modal.close()
        expect(modal.isOpen).toBe(true)

        allow(true)

        expect(await closing).toBe(true)
        expect(modal.state).toBe('closed')
    })

    it('keeps the parent open when a child cancels', async () => {
        const parent = open()
        const child = open({ beforeClose: () => false })

        expect(await parent.close()).toBe(false)
        expect(parent.isOpen).toBe(true)
        expect(child.isOpen).toBe(true)
    })

    it('passes the reason, and closes anyway when forced', async () => {
        const events: BeforeCloseEvent[] = []
        const modal = open({
            beforeClose: (event) => {
                events.push(event)
                event.cancel()

                return false
            },
        })

        expect(await modal.close('navigation', { force: true })).toBe(true)
        expect(modal.state).toBe('closed')
        expect(events.map(({ reason, cancelable }) => ({ reason, cancelable }))).toEqual([{ reason: 'navigation', cancelable: false }])
    })

    it('runs the close callbacks of forced closes', async () => {
        let closed = false
        open({ onClose: () => (closed = true) })

        await stack.closeAll('navigation', { force: true, immediate: true })

        expect(closed).toBe(true)
    })

    it('tracks the top modal and the parent and child of each modal', () => {
        const first = open()
        const second = open()
        second.mounted = true
        const third = open()

        expect(third.onTopOfStack).toBe(true)
        expect(second.getParentModal()).toBe(first)
        expect(second.getChildModal()).toBe(third)

        second.close()

        // The closing modal stays in the stack for its transition, but no longer counts
        expect(stack.top()).toBe(first)
        expect(first.getChildModal()).toBeNull()
        expect(third.state).toBe('closed')
    })

    it('resets the base URL once the last modal leaves', () => {
        stack.baseUrl = '/users'
        const modal = open()

        modal.close()

        expect(stack.baseUrl).toBeNull()
    })

    it('notifies subscribers of changes', () => {
        let calls = 0
        const unsubscribe = stack.subscribe(() => calls++)
        const modal = open()

        modal.updateProps({ name: 'Ann' })
        unsubscribe()
        modal.close()

        expect(calls).toBe(2)
        expect(modal.props).toEqual({ name: 'Ann' })
    })

    it('keeps its methods bound, and closes programmatically when an event handler passes the event', async () => {
        const reasons: string[] = []
        const modal = open({ beforeClose: ({ reason }) => void reasons.push(reason) })
        const { close, emit, on } = modal
        const received: unknown[] = []

        on('saved', (value) => received.push(value))
        emit('saved', 1)
        await close(new MouseEvent('click') as never)

        expect(received).toEqual([1])
        expect(reasons).toEqual(['programmatic'])
        expect(modal.state).toBe('closed')
    })

    it('emits events to listeners in kebab case', () => {
        const modal = open()
        const received: unknown[] = []

        modal.on('userUpdated', (value) => received.push(value))
        modal.emit('user-updated', 1)
        modal.emit('userUpdated', 2)

        expect(received).toEqual([1, 2])
    })
})
