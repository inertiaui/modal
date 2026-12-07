<script setup>
import { Modal } from '@inertiaui/modal-vue'

defineProps({
    label: { type: String, required: true },
})
</script>

<template>
    <Modal :title="label" description="Close it with the button, the Esc key, or a click outside.">
        <template #footer="{ close }">
            <button type="button" class="btn-outline" @click="close">Close</button>
        </template>
    </Modal>
</template>
