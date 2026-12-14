<script setup>
import { router } from '@inertiajs/vue3'
import { Modal } from '@inertiaui/modal-vue'
</script>

<template>
    <Modal @close="router.reload()">
        <h2 class="text-lg font-medium text-gray-900">Sync the invoice</h2>

        <p class="mt-2 text-sm">Closing this modal reloads the page beneath it.</p>
    </Modal>
</template>
