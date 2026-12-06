<script setup>
import { Modal, ModalLink, visitModal } from '@inertiaui/modal-vue'

import Container from '../Container.vue'

function closeAndReopen(close) {
    close()
    visitModal('#reopen')
}
</script>

<template>
    <Container>
        <h2 class="text-lg font-medium text-gray-900">#290 Reopening a local modal while it closes</h2>

        <ModalLink href="#reopen" data-testid="open-modal" class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
            Open modal
        </ModalLink>
    </Container>

    <Modal name="reopen" #default="{ close }">
        <h2 class="text-lg font-medium text-gray-900">Local modal</h2>

        <button type="button" data-testid="close-and-reopen" @click="closeAndReopen(close)">Close and reopen</button>
    </Modal>
</template>
