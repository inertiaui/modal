import { App, resetLayoutProps, setLayoutProps, usePage } from '@inertiajs/vue3'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, onTestFinished } from 'vitest'
import { createApp, createSSRApp, defineComponent, h, inject, provide, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { Modal as ModalInstance, putConfig, stack } from '../../common'
import Modal from '../src/Modal'
import { ModalRoot, withModal } from '../src/ModalRoot'
import { modalPage, page } from './setup'

const Users = defineComponent({ props: { title: String }, setup: (props) => () => h('h1', props.title) })

const DefaultLayout = defineComponent({
    setup:
        (_, { slots }) =>
        () =>
            h('div', { 'data-testid': 'default-layout' }, slots.default?.()),
})

/**
 * A page modal that reads the main page and what a provider around the app provides.
 */
const EditUser = defineComponent({
    props: { name: String },
    setup(props) {
        const inertiaPage = usePage()
        const theme = inject('theme', 'light')

        return () => h('p', { 'data-testid': 'modal' }, `${props.name} on ${inertiaPage.component} in ${theme}`)
    },
})

const Skeleton = defineComponent({ render: () => h('p', 'Loading the page beneath') })

const app = (initialPage = page('Users', '/users', { title: 'All users' }), initialComponent: Component = Users) =>
    h(App as Component, {
        initialPage,
        initialComponent,
        resolveComponent: (name: string) => ({ Users, EditUser })[name],
        defaultLayout: () => DefaultLayout,
    })

const ThemeProvider = defineComponent({
    props: { theme: String },
    setup(props, { slots }) {
        provide('theme', props.theme)

        return () => slots.default?.()
    },
})

const byTestId = (id: string) => document.querySelector(`[data-testid="${id}"]`)

describe('ModalRoot', () => {
    it('renders the page, and the page modals inside the app, with its providers', async () => {
        mount(() => h(ThemeProvider, { theme: 'dark' }, () => h(ModalRoot, null, () => app())), { attachTo: document.body })
        await flushPromises()

        stack.add(new ModalInstance({ page: modalPage('EditUser', '/users/1/edit', { name: 'Ann' }), component: EditUser }))
        await flushPromises()

        expect(byTestId('default-layout')!.textContent).toBe('All users')
        expect(byTestId('modal')!.textContent).toBe('Ann on Users in dark')
    })

    it('renders the skeleton for a modal page that renders as the main page', async () => {
        const wrapper = mount(() => h(ModalRoot, null, () => app(modalPage('EditUser', '/users/1/edit'), EditUser)), { attachTo: document.body })
        await flushPromises()

        expect(byTestId('default-layout')!.querySelector('.im-skeleton')).not.toBeNull()
        wrapper.unmount()

        putConfig('skeleton', Skeleton)
        mount(() => h(ModalRoot, null, () => app(modalPage('EditUser', '/users/1/edit'), EditUser)), { attachTo: document.body })
        await flushPromises()

        expect(document.body.textContent).toContain('Loading the page beneath')
    })

    it('finds the App inside the elements and providers of a custom setup, and takes a skeleton prop or slot', async () => {
        const wrapper = mount(
            () =>
                h(ModalRoot, { skeleton: Skeleton }, () =>
                    h('section', [h('span', 'Before'), h(ThemeProvider, { theme: 'dark' }, () => app(modalPage('EditUser', '/users/1/edit'), EditUser))]),
                ),
            { attachTo: document.body },
        )
        await flushPromises()

        expect(document.body.textContent).toContain('Before')
        expect(document.body.textContent).toContain('Loading the page beneath')
        wrapper.unmount()

        mount(
            () =>
                h(ModalRoot, null, {
                    default: () => app(modalPage('EditUser', '/users/1/edit'), EditUser),
                    skeleton: () => h('p', 'From the slot'),
                }),
            { attachTo: document.body },
        )
        await flushPromises()

        expect(document.body.textContent).toContain('From the slot')
    })

    it("wraps the root component of the app from createInertiaApp's withApp", async () => {
        const root = document.createElement('div')
        document.body.append(root)

        const vueApp = createApp({ render: () => app() })
        withModal(vueApp)
        withModal(vueApp)
        vueApp.mount(root)
        await flushPromises()

        stack.add(new ModalInstance({ page: modalPage('EditUser', '/users/1/edit', { name: 'Ann' }), component: EditUser }))
        await flushPromises()

        expect(byTestId('default-layout')!.textContent).toBe('All users')
        expect(document.querySelectorAll('[data-testid="modal"]')).toHaveLength(1)
        vueApp.unmount()
    })

    it('passes the layout props a page sets to its layout', async () => {
        onTestFinished(resetLayoutProps)

        const Layout = defineComponent({
            props: { heading: String },
            setup:
                (props, { slots }) =>
                () =>
                    h('div', { 'data-testid': 'layout' }, [h('h2', props.heading), slots.default?.()]),
        })
        const Team = defineComponent({
            setup() {
                setLayoutProps({ heading: 'Team' })

                return () => h('p', 'Members')
            },
        })

        const team = () =>
            h(App as Component, { initialPage: page('Team', '/team'), initialComponent: Team, resolveComponent: () => Team, defaultLayout: () => Layout })

        mount(() => h(ModalRoot, null, team), { attachTo: document.body })
        await flushPromises()

        expect(byTestId('layout')!.textContent).toBe('TeamMembers')
    })

    it("throws when it doesn't wrap Inertia's App", () => {
        expect(() => mount(() => h(ModalRoot, null, () => h('p', 'No app')))).toThrow("didn't find Inertia's App")
    })

    it('renders the skeleton on the server, without the modals or the backdrop (#284)', async () => {
        stack.add(new ModalInstance({ page: modalPage('EditUser', '/users/1/edit', { name: 'Ann' }), component: EditUser }))

        const ssrApp = createSSRApp({ render: () => app(modalPage('EditUser', '/users/1/edit'), EditUser) })
        withModal(ssrApp, { ssr: true })
        const html = await renderToString(ssrApp)

        expect(html).toContain('im-skeleton')
        expect(html).not.toContain('im-backdrop')
        expect(html).not.toContain('data-testid="modal"')
    })

    it('renders the loading slot inside the styled modal, or a loading component from its prop', async () => {
        const wrapper = mount(() => h(ModalRoot, null, { default: () => app(), loading: () => h('p', 'Fetching the user') }), { attachTo: document.body })
        await flushPromises()
        stack.add(new ModalInstance({ loading: true, config: { maxWidth: 'sm' } }))
        await flushPromises()

        // An app an earlier test mounted may render the modal as well
        const panel = [...document.querySelectorAll('.im-modal-content')].find((element) => element.textContent?.includes('Fetching the user'))
        expect(panel!.parentElement!.className).toContain('sm:max-w-iui-modal-sm')
        wrapper.unmount()
        stack.reset()

        const Loading = defineComponent({ render: () => h(Modal, { slideover: true }, () => h('p', 'Custom loading')) })
        mount(() => h(ModalRoot, { loading: Loading }, () => app()), { attachTo: document.body })
        await flushPromises()
        stack.add(new ModalInstance({ loading: true }))
        await flushPromises()

        expect([...document.querySelectorAll('.im-slideover-content')].some((element) => element.textContent?.includes('Custom loading'))).toBe(true)
    })
})
