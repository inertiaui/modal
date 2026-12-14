import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'

import { putConfig, resetConfig } from '../config'
import { Modal, stack } from '../stack'
import type { BeforeCloseEvent, ModalCloseEvent } from '../types'

const open = (options: ConstructorParameters<typeof Modal>[0] = {}) => stack.add(new Modal(options))

/**
 * Dispatch beforeunload like a reload does, and tell whether the page asked to stay.
 */
const unloadIsPrevented = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))

describe('the modal stack', () => {
    beforeEach(() => stack.reset())

    afterEach(() => resetConfig())

    it('removes a closed modal at once when nothing renders its transition', async () => {
        const modal = open()

        expect(await modal.close()).toBe(true)
        expect(modal.state).toBe('closed')
        expect(stack.modals).toEqual([])
    })

    it('tells its subscribers when the URL of the page beneath the modals changes', () => {
        const listener = vi.fn()
        const unsubscribe = stack.subscribe(listener)

        stack.baseUrl = '/users'
        stack.baseUrl = '/users'

        expect(listener).toHaveBeenCalledOnce()
        unsubscribe()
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

    it('calls back once the adapter reports the enter transition, only the first time and while open', () => {
        const entered: string[] = []
        const modal = open({ onAfterEnter: () => entered.push('open') })
        const closing = open({ onAfterEnter: () => entered.push('closing') })
        closing.mounted = true
        closing.close()

        modal.afterEnter()
        modal.afterEnter()
        closing.afterEnter()

        expect(entered).toEqual(['open'])
        expect([modal.entered, closing.entered]).toEqual([true, false])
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

    it('resolves the closed promise and onClose with the result, and closes the modals stacked on it without one', async () => {
        const onClose = vi.fn()
        const parent = open({ onClose })
        const child = open()

        await parent.close('programmatic', { result: { id: 7 } })

        expect(await parent.closed).toEqual({ reason: 'programmatic', result: { id: 7 } })
        expect(onClose).toHaveBeenCalledWith({ reason: 'programmatic', result: { id: 7 } })
        expect(await child.closed).toEqual({ reason: 'programmatic', result: undefined })
    })

    it('resolves the closed promise once a before-close callback lets the modal close', async () => {
        let allowed = false
        const modal = open({ beforeClose: () => allowed })
        const settled: ModalCloseEvent[] = []
        modal.closed.then((event) => settled.push(event))

        await modal.resolve('first')
        await Promise.resolve()
        expect(settled).toEqual([])

        allowed = true
        await modal.resolve('second')
        await Promise.resolve()
        expect(settled).toEqual([{ reason: 'programmatic', result: 'second' }])
    })

    it('builds submit options that close the modal once the request succeeds, after its own onSuccess and past its guards', async () => {
        const confirm = vi.fn(() => false)
        putConfig('confirm', confirm)
        const onClose = vi.fn()
        const parent = open()
        const modal = open({ onClose })
        modal.guard(() => true)
        const onError = vi.fn()
        const calls: string[] = []

        const options = modal.closeOnSuccess({
            preserveScroll: true,
            onError,
            onSuccess: () => {
                calls.push(`onSuccess while ${modal.state}`)
            },
            result: (response: { id: number }) => ({ id: response.id }),
        })

        expect(options).not.toHaveProperty('result')
        expect(options.preserveScroll).toBe(true)
        expect(options.onError).toBe(onError)
        expect(modal.isOpen).toBe(true)

        await options.onSuccess({ id: 7 })

        expect(calls).toEqual(['onSuccess while open'])
        expect(confirm).not.toHaveBeenCalled()
        expect(onClose).toHaveBeenCalledWith({ reason: 'programmatic', result: { id: 7 } })
        expect(modal.isOpen).toBe(false)
        expect(parent.isOpen).toBe(true)
    })

    it('asks the confirm config while a guard reports unsaved changes, and only for closes it may cancel', async () => {
        const confirm = vi.fn(() => false)
        putConfig('confirm', confirm)
        let dirty = false
        const modal = open()
        modal.guard(() => dirty, 'Discard the role?')

        expect(await modal.close('escape')).toBe(true)
        expect(confirm).not.toHaveBeenCalled()

        const guarded = open()
        guarded.guard(() => dirty, 'Discard the role?')
        dirty = true

        expect(await guarded.close('escape')).toBe(false)
        expect(confirm).toHaveBeenCalledWith('Discard the role?', { modal: guarded, reason: 'escape' })
        expect(await guarded.close('server', { force: true })).toBe(true)
        expect(confirm).toHaveBeenCalledOnce()
    })

    it('waits for an async confirm, and closes once it resolves to true', async () => {
        let answer: (value: boolean) => void = () => {}
        putConfig('confirm', () => new Promise<boolean>((resolve) => (answer = resolve)))
        const modal = open()
        modal.guard(() => true)

        const closing = modal.close('close-button')
        expect(modal.isOpen).toBe(true)

        answer(true)

        expect(await closing).toBe(true)
        expect(modal.state).toBe('closed')
    })

    it('asks before unload while an open modal has unsaved changes, until the guard goes or the modal closes', async () => {
        let dirty = true
        const first = open()
        const removeGuard = first.guard(() => dirty)

        expect(unloadIsPrevented()).toBe(true)

        dirty = false
        expect(unloadIsPrevented()).toBe(false)

        dirty = true
        removeGuard()
        expect(unloadIsPrevented()).toBe(false)

        const second = open()
        second.guard(() => true)
        expect(unloadIsPrevented()).toBe(true)

        await second.close('server', { force: true })
        expect(unloadIsPrevented()).toBe(false)
    })

    it('polls while the browser tab is in the background, unless the poll pauses there until the tab shows again', () => {
        vi.useFakeTimers()
        const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
        onTestFinished(() => {
            vi.useRealTimers()
            vi.restoreAllMocks()
        })
        const setHidden = (value: boolean) => {
            hidden.mockReturnValue(value)
            document.dispatchEvent(new Event('visibilitychange'))
        }
        const modal = open()
        const reload = vi.spyOn(modal, 'reload').mockResolvedValue()

        modal.poll(1000)
        modal.poll(1000, {}, { background: 'pause' })
        vi.advanceTimersByTime(3000)
        expect(reload).toHaveBeenCalledTimes(3)

        // The paused poll makes the reload it skipped at once, and goes on with its interval from there
        setHidden(false)
        expect(reload).toHaveBeenCalledTimes(4)
        vi.advanceTimersByTime(3000)
        expect(reload).toHaveBeenCalledTimes(10)

        // Back before its next reload, it skipped none
        vi.advanceTimersByTime(500)
        setHidden(true)
        vi.advanceTimersByTime(400)
        setHidden(false)
        expect(reload).toHaveBeenCalledTimes(10)

        // Once the modal closes, the tab showing again reloads nothing
        setHidden(true)
        vi.advanceTimersByTime(2000)
        expect(reload).toHaveBeenCalledTimes(12)
        modal.close()
        setHidden(false)
        expect(reload).toHaveBeenCalledTimes(12)
    })

    it('opens a kept local modal again as the same modal, without the listeners of the previous visit', async () => {
        const fromVisit = vi.fn()
        const fromComponent = vi.fn()
        const modal = open({ name: 'filters', keepMounted: true, listeners: { applied: fromVisit } })
        modal.on('applied', fromComponent)

        await modal.close()
        expect(modal.state).toBe('closed')
        expect(stack.keptModal('filters')).toBe(modal)

        const firstClosed = modal.closed
        modal.reopen({ props: { page: 2 } })
        stack.add(modal)
        modal.emit('applied')

        expect(modal.isOpen).toBe(true)
        expect(modal.props).toEqual({ page: 2 })
        expect(modal.closed).not.toBe(firstClosed)
        expect(fromVisit).not.toHaveBeenCalled()
        expect(fromComponent).toHaveBeenCalledOnce()
    })
})
