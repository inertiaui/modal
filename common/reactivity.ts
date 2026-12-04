/**
 * The core keeps its state in plain objects and arrays. The Vue adapter makes
 * them reactive so templates track them; the React adapter keeps them plain
 * and re-renders through the stack's subscribe() instead.
 */
export interface Reactivity {
    reactive<T extends object>(value: T): T
    markRaw<T extends object>(value: T): T
}

export const reactivity: Reactivity = {
    reactive: (value) => value,
    markRaw: (value) => value,
}

export function configureReactivity(implementation: Reactivity): void {
    reactivity.reactive = implementation.reactive
    reactivity.markRaw = implementation.markRaw
}
