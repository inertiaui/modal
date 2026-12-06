<script setup>
import { Modal, ModalLink } from '@inertiaui/modal-vue'
import { ref } from 'vue'

import Container from './Container.vue'

const links = ['Dashboard', 'Orders', 'Products', 'Customers', 'Reports', 'Settings']
const items = Array.from({ length: 30 }, (_, index) => `Notification ${index + 1}`)
const tags = ['Laravel', 'Inertia', 'Vue', 'React', 'Tailwind', 'Pest', 'Vite', 'PHP', 'Rust', 'TypeScript']

const events = ref([])

function log(event) {
    events.value = [...events.value, event]
    window.gestureEvents = events.value
}

const keepOpen = ({ reason }) => reason !== 'swipe'
</script>

<template>
    <Container>
        <h2 class="text-lg font-medium text-gray-900">Gestures</h2>

        <p class="mt-1 text-sm text-gray-500">Swipe a slideover toward its edge to close it. On a phone, the sheets come up from the bottom, and swipe down.</p>

        <div class="mt-4 flex flex-wrap gap-2">
            <ModalLink
                href="#menu"
                slideover
                data-testid="open-right"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                @close="log(`close:${$event.reason}`)"
            >
                Right slideover
            </ModalLink>

            <ModalLink
                href="#menu"
                slideover
                position="left"
                data-testid="open-left"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                @close="log(`close:${$event.reason}`)"
            >
                Left slideover
            </ModalLink>

            <ModalLink
                href="#notifications"
                slideover
                position="bottom"
                data-testid="open-bottom"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                @close="log(`close:${$event.reason}`)"
            >
                Bottom slideover
            </ModalLink>

            <ModalLink
                href="#notifications"
                slideover
                position="top"
                data-testid="open-top"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                @close="log(`close:${$event.reason}`)"
            >
                Top slideover
            </ModalLink>

            <ModalLink
                href="#menu"
                slideover
                close-explicitly
                data-testid="open-explicit"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                @close-prevented="log(`prevented:${$event.reason}:${$event.preventedBy}`)"
            >
                Close explicitly
            </ModalLink>

            <ModalLink
                href="#menu"
                slideover
                :before-close="keepOpen"
                data-testid="open-kept"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                @close-prevented="log(`prevented:${$event.reason}:${$event.preventedBy}`)"
            >
                Kept open by beforeClose
            </ModalLink>

            <ModalLink
                href="#menu"
                slideover
                :swipe-to-close="false"
                data-testid="open-no-swipe"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
            >
                Without swipeToClose
            </ModalLink>

            <ModalLink
                href="#sheet"
                sheet-below="sm"
                data-testid="open-sheet"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                @close="log(`close:${$event.reason}`)"
            >
                Sheet below sm
            </ModalLink>

            <ModalLink
                href="#article"
                sheet-below="sm"
                data-testid="open-sheet-outside"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                @close="log(`close:${$event.reason}`)"
            >
                Sheet that scrolls outside
            </ModalLink>

            <ModalLink
                href="#menu"
                slideover
                sheet-below="md"
                data-testid="open-slideover-sheet"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                @close="log(`close:${$event.reason}`)"
            >
                Slideover, sheet below md
            </ModalLink>

            <ModalLink
                href="#sheet"
                fullscreen-below="sm"
                sheet-below="md"
                data-testid="open-fullscreen-sheet"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
            >
                Fullscreen below sm, sheet below md
            </ModalLink>
        </div>

        <p class="mt-4 text-sm text-gray-500">
            Events: <span data-testid="events">{{ events.join(', ') }}</span>
        </p>
    </Container>

    <Modal name="menu" title="Menu" description="Swipe toward the edge to close." v-slot="{ config, close }">
        <nav class="grid gap-1">
            <a v-for="link in links" :key="link" href="#" class="rounded-md px-2 py-1.5 text-sm hover:bg-gray-100" @click.prevent>{{ link }}</a>
        </nav>

        <div data-testid="tags" class="mt-4 flex gap-2 overflow-x-auto pb-2">
            <span v-for="tag in tags" :key="tag" class="shrink-0 rounded-full bg-gray-100 px-3 py-1 text-sm">{{ tag }}</span>
        </div>

        <label class="mt-4 block text-sm font-medium">Search <input name="search" class="mt-1 block w-full rounded-md border px-3 py-1.5" /></label>

        <div class="mt-4 flex justify-end gap-2">
            <ModalLink href="#details" :slideover="config.slideover" :position="config.position" class="rounded-md border px-3 py-1.5 text-sm">
                Open details
            </ModalLink>
            <button type="button" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" @click="close">Done</button>
        </div>
    </Modal>

    <Modal name="details" title="Details">
        <p class="text-sm text-gray-500">Swipe this one away to see the menu beneath move back.</p>
    </Modal>

    <Modal name="notifications" title="Notifications" description="Swipe toward the edge to close.">
        <ul class="divide-y divide-gray-100 text-sm">
            <li v-for="item in items" :key="item" class="py-2">{{ item }}</li>
        </ul>
    </Modal>

    <Modal name="sheet" title="Share" description="As a sheet, swipe down to close. Fullscreen, use the close button." scroll="inside">
        <label class="block text-sm font-medium">Message <input name="message" class="mt-1 block w-full rounded-md border px-3 py-1.5" /></label>

        <ul class="mt-4 divide-y divide-gray-100 text-sm">
            <li v-for="item in items" :key="item" class="py-2">{{ item }}</li>
        </ul>

        <template #footer="{ close, config }">
            <div class="flex justify-end gap-2">
                <ModalLink href="#details" :sheet-below="config.sheetBelow" class="rounded-md border px-3 py-1.5 text-sm">Open another sheet</ModalLink>
                <button type="button" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" @click="close">Send</button>
            </div>
        </template>
    </Modal>

    <Modal name="article">
        <h2 class="text-lg font-semibold">Release notes</h2>
        <p v-for="item in items" :key="item" class="mt-3 text-sm text-gray-500">{{ item }}: the panel itself scrolls once the sheet reaches its max height.</p>
    </Modal>
</template>
