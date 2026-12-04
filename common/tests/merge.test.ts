import { describe, expect, it } from 'vitest'

import { fillOnceProps, mergePage } from '../merge'
import type { PageResponse } from '../types'

const page = (props: Record<string, unknown>, extra: Partial<PageResponse> = {}): PageResponse => ({
    component: 'Users/Edit',
    url: '/users/1/edit',
    version: '1',
    props,
    ...extra,
})

describe('mergePage', () => {
    it('keeps the props a partial reload leaves out', () => {
        const merged = mergePage(page({ user: 'a', roles: ['x'] }), page({ roles: ['y'] }), { partial: true, only: ['roles'] })

        expect(merged.props).toEqual({ user: 'a', roles: ['y'] })
    })

    it('replaces all props on a full reload', () => {
        const merged = mergePage(page({ user: 'a', roles: ['x'] }), page({ roles: ['y'] }))

        expect(merged.props).toEqual({ roles: ['y'] })
    })

    it('replaces all props when the component changed', () => {
        const merged = mergePage(page({ user: 'a' }), page({ roles: ['y'] }, { component: 'Users/Show' }), { partial: true })

        expect(merged.props).toEqual({ roles: ['y'] })
    })

    it('appends and prepends merge props', () => {
        const current = page({ posts: [1, 2], comments: [1, 2] })
        const response = page({ posts: [3], comments: [0] }, { mergeProps: ['posts'], prependProps: ['comments'] })

        expect(mergePage(current, response, { partial: true }).props).toEqual({ posts: [1, 2, 3], comments: [0, 1, 2] })
    })

    it('replaces items that match on the given key instead of appending them', () => {
        const current = page({
            users: [
                { id: 1, name: 'Ann' },
                { id: 2, name: 'Bob' },
            ],
        })
        const response = page(
            {
                users: [
                    { id: 2, name: 'Bobby' },
                    { id: 3, name: 'Cat' },
                ],
            },
            { mergeProps: ['users'], matchPropsOn: ['users.id'] },
        )

        expect(mergePage(current, response, { partial: true }).props.users).toEqual([
            { id: 1, name: 'Ann' },
            { id: 2, name: 'Bobby' },
            { id: 3, name: 'Cat' },
        ])
    })

    it('prepends matched items before the ones that remain', () => {
        const current = page({ users: [{ id: 1 }, { id: 2, v: 'old' }] })
        const response = page({ users: [{ id: 2, v: 'new' }, { id: 3 }] }, { prependProps: ['users'], matchPropsOn: ['users.id'] })

        expect(mergePage(current, response, { partial: true }).props.users).toEqual([{ id: 2, v: 'new' }, { id: 3 }, { id: 1 }])
    })

    it('deep merges nested objects and arrays', () => {
        const current = page({ feed: { items: [1], cursor: 'a', meta: { total: 1 } } })
        const response = page({ feed: { items: [2], cursor: 'b', meta: { pages: 2 } } }, { deepMergeProps: ['feed'] })

        expect(mergePage(current, response, { partial: true }).props.feed).toEqual({ items: [1, 2], cursor: 'b', meta: { total: 1, pages: 2 } })
    })

    it('merges a reload of a nested prop into its parent', () => {
        const current = page({ user: { name: 'Ann', address: { city: 'Old' } } })
        const response = page({ user: { address: { city: 'New' } } })

        expect(mergePage(current, response, { partial: true, only: ['user.address'] }).props.user).toEqual({ name: 'Ann', address: { city: 'New' } })
    })

    it('keeps the deferred props of the page it reloads', () => {
        const current = page({ a: 1 }, { deferredProps: { default: ['b'] } })

        expect(mergePage(current, page({ b: 2 }), { partial: true, only: ['b'] }).deferredProps).toEqual({ default: ['b'] })
    })
})

describe('fillOnceProps', () => {
    it('fills in once props the server left out, with their expiry', () => {
        const current = page({ plans: ['basic'] }, { onceProps: { plans: { prop: 'plans', expiresAt: 123 } } })
        const response = fillOnceProps(page({ user: 'a' }, { onceProps: { plans: { prop: 'plans', expiresAt: null } } }), current)

        expect(response.props).toEqual({ user: 'a', plans: ['basic'] })
        expect(response.onceProps!.plans.expiresAt).toBe(123)
    })

    it('keeps a once prop the server sent again', () => {
        const current = page({ plans: ['basic'] }, { onceProps: { plans: { prop: 'plans' } } })
        const response = fillOnceProps(page({ plans: ['pro'] }, { onceProps: { plans: { prop: 'plans' } } }), current)

        expect(response.props.plans).toEqual(['pro'])
    })
})
