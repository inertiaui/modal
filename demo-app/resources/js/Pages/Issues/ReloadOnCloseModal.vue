<script setup>
import { Modal, ModalLink } from '@inertiaui/modal-vue'

defineProps({
    name: String,
    count: String,
    line: String,
})
</script>

<template>
    <Modal>
        <h2 class="text-lg font-medium text-gray-900">{{ name }}</h2>

        <p :data-testid="`count-${name}`" class="mt-2 text-sm">{{ count }}</p>

        <ModalLink v-if="line" :href="line" reload-on-close data-testid="open-line" class="mt-4 inline-block text-sm text-indigo-600">
            Edit a line
        </ModalLink>
    </Modal>
</template>
