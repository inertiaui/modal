<script setup>
import { Link } from '@inertiajs/vue3'
import { Modal, ModalLink } from '@inertiaui/modal-vue'

import Container from '../Pages/Container.vue'
</script>

<template>
    <Container>
        <h2 class="text-lg font-medium text-gray-900">#297 A local modal in a persistent layout</h2>

        <ModalLink href="#layout-modal" data-testid="open-modal" class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
            Open modal
        </ModalLink>

        <slot />
    </Container>

    <Modal name="layout-modal">
        <h2 class="text-lg font-medium text-gray-900">Layout modal</h2>

        <Link href="/issues/297/second" data-testid="to-second-page">Go to the second page</Link>
    </Modal>
</template>
