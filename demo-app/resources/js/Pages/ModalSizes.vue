<script setup>
import { Modal, ModalLink } from '@inertiaui/modal-vue'
import { ref } from 'vue'

import Container from './Container.vue'

const filters = ['In stock', 'On sale', 'Free shipping', 'New arrivals']
const advanced = ['Brand', 'Color', 'Size', 'Material', 'Min price', 'Max price', 'Rating', 'Seller', 'Warehouse', 'Delivery date', 'Warranty', 'Origin']
const sections = ['Introduction', 'Background', 'What we built', 'How it works', 'What we learned', 'Next steps']
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const entered = ref(0)

function afterEnter() {
    entered.value++
    window.afterEnterTimes = [...(window.afterEnterTimes ?? []), performance.now()]
}
</script>

<template>
    <Container>
        <h2 class="text-lg font-medium text-gray-900">Modal Sizes</h2>

        <p class="mt-1 text-sm text-gray-500">Slideovers on every side, modals that fill the screen, and the full width.</p>

        <div class="mt-4 flex flex-wrap gap-2">
            <ModalLink
                href="#filters"
                slideover
                position="bottom"
                data-testid="open-bottom"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
            >
                Bottom slideover
            </ModalLink>

            <ModalLink
                href="#news"
                slideover
                position="top"
                data-testid="open-top"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
            >
                Top slideover
            </ModalLink>

            <ModalLink
                href="#invite"
                slideover
                position="left"
                data-testid="open-left"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
            >
                Left slideover
            </ModalLink>

            <ModalLink href="#editor" fullscreen data-testid="open-fullscreen" class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
                Fullscreen
            </ModalLink>

            <ModalLink
                href="#invite"
                fullscreen-below="md"
                data-testid="open-fullscreen-below"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
            >
                Fullscreen below md
            </ModalLink>

            <ModalLink
                href="#report"
                max-width="full"
                data-testid="open-full-width"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
            >
                Full width
            </ModalLink>

            <ModalLink
                href="#invite"
                data-testid="open-entered"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                @after-enter="afterEnter"
            >
                Count after-enter
            </ModalLink>
        </div>

        <p class="mt-4 text-sm text-gray-500">
            Entered: <span data-testid="entered-count">{{ entered }}</span>
        </p>
    </Container>

    <Modal name="filters" title="Filters" description="Narrow down the products in this list.">
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label v-for="filter in filters" :key="filter" class="flex items-center gap-2 text-sm">
                <input type="checkbox" class="rounded border-gray-300" /> {{ filter }}
            </label>
        </div>

        <template #footer="{ close }">
            <div class="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <ModalLink href="#reset" class="rounded-md border px-3 py-1.5 text-center text-sm">Reset filters</ModalLink>
                <ModalLink href="#advanced" slideover position="bottom" class="rounded-md border px-3 py-1.5 text-center text-sm">More filters</ModalLink>
                <button type="button" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" @click="close">Apply</button>
            </div>
        </template>
    </Modal>

    <Modal name="advanced" title="More filters" description="Every filter this list supports.">
        <div class="grid gap-4 sm:grid-cols-2">
            <label v-for="field in advanced" :key="field" class="block text-sm font-medium">
                {{ field }}
                <input :name="field" class="mt-1 block w-full rounded-md border-gray-300 px-3 py-1.5 text-sm" />
            </label>
        </div>

        <template #footer="{ close }">
            <div class="flex justify-end">
                <button type="button" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" @click="close">Done</button>
            </div>
        </template>
    </Modal>

    <Modal name="reset" max-width="sm" title="Reset filters?" description="This clears every filter you picked.">
        <template #footer="{ close }">
            <button type="button" class="rounded-md border px-3 py-1.5 text-sm" @click="close">Cancel</button>
            <button type="button" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" @click="close">Reset</button>
        </template>
    </Modal>

    <Modal name="news" title="What's new" description="Version 4.0 is out, with slideovers on every side of the screen.">
        <p class="text-sm">Open a slideover from the top or bottom, fill the screen with a modal, or let it fill the screen on phones only.</p>

        <template #footer="{ close }">
            <div class="flex justify-end">
                <button type="button" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" @click="close">Got it</button>
            </div>
        </template>
    </Modal>

    <Modal name="editor" scroll="inside" title="New post" description="Write a post for the team blog.">
        <form id="post-form" class="space-y-6" @submit.prevent>
            <label class="block text-sm font-medium"
                >Title <input value="Shipping 4.0" class="mt-1 block w-full rounded-md border-gray-300 px-3 py-1.5"
            /></label>

            <section v-for="section in sections" :key="section">
                <h3 class="text-sm font-semibold">{{ section }}</h3>
                <textarea rows="5" class="mt-1 block w-full rounded-md border-gray-300 px-3 py-1.5 text-sm"></textarea>
            </section>
        </form>

        <template #footer="{ close }">
            <button type="button" class="rounded-md border px-3 py-1.5 text-sm" @click="close">Cancel</button>
            <button type="button" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" @click="close">Publish</button>
        </template>
    </Modal>

    <Modal name="invite" title="Invite member" description="They get an email with a link to join Acme.">
        <label class="block text-sm font-medium"
            >Email <input value="esther@example.com" class="mt-1 block w-full rounded-md border-gray-300 px-3 py-1.5"
        /></label>

        <template #footer="{ close }">
            <button type="button" class="rounded-md border px-3 py-1.5 text-sm" @click="close">Cancel</button>
            <button type="button" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" @click="close">Send invite</button>
        </template>
    </Modal>

    <Modal name="report" title="Monthly report" description="Orders and revenue per month.">
        <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
                <thead>
                    <tr class="border-b">
                        <th class="py-2 pr-4 font-medium">Metric</th>
                        <th v-for="month in months" :key="month" class="py-2 pr-4 font-medium">{{ month }}</th>
                    </tr>
                </thead>
                <tbody>
                    <tr class="border-b">
                        <td class="py-2 pr-4">Orders</td>
                        <td v-for="(month, index) in months" :key="month" class="py-2 pr-4">{{ 120 + index * 7 }}</td>
                    </tr>
                    <tr>
                        <td class="py-2 pr-4">Revenue</td>
                        <td v-for="(month, index) in months" :key="month" class="py-2 pr-4">${{ (4200 + index * 310).toLocaleString('en-US') }}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </Modal>
</template>
