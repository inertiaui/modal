<script setup>
import { Modal, ModalLink } from '@inertiaui/modal-vue'
import { ref } from 'vue'

import Container from '../Container.vue'

const clicks = ref(0)
</script>

<template>
    <Container>
        <h2 class="text-lg font-medium text-gray-900">#320 A kept local modal opened again with other options</h2>

        <div class="mt-4 flex gap-2">
            <ModalLink href="#filters" data-testid="open-modal" class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
                Open modal
            </ModalLink>

            <ModalLink
                href="#filters"
                max-width="sm"
                :close-button="false"
                data-testid="open-small-modal"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
            >
                Open small modal without close button
            </ModalLink>

            <ModalLink
                href="#filters"
                :blocking="false"
                data-testid="open-non-blocking"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
            >
                Open modal without blocking the page
            </ModalLink>

            <button type="button" data-testid="page-button" class="rounded-md bg-gray-200 px-2 py-1 text-xs" @click="clicks++">
                Page button clicked {{ clicks }} times
            </button>
        </div>
    </Container>

    <Modal name="filters" keep-mounted #default="{ close }">
        <h2 class="text-lg font-medium text-gray-900">Filters</h2>

        <button type="button" data-testid="close-modal" @click="close">Done</button>
    </Modal>
</template>
