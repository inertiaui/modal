<script setup>
import { Modal } from '@inertiaui/modal-vue'
</script>

<template>
    <Modal>
        <h2 class="text-lg font-semibold">Slow modal</h2>
        <p class="mt-1 text-sm text-gray-500" data-testid="slow-content">The page arrived after the loading panel.</p>
    </Modal>
</template>
