<script setup>
import { Modal } from '@inertiaui/modal-vue'
</script>

<template>
    <Modal
        :close-button="false"
        :close-explicitly="true"
        max-width="2xl"
        :part-classes="{ panel: 'min-h-screen bg-red-100 p-8' }"
        position="left"
        :slideover="true"
    >
        <div class="flex justify-between">
            <h2 class="text-lg font-medium text-gray-900">Slideover with Props</h2>
        </div>
    </Modal>
</template>
