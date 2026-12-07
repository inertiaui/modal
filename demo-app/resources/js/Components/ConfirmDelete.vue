<script setup>
import { Modal } from '@inertiaui/modal-vue'

defineProps({ name: String })
</script>

<template>
    <Modal max-width="sm" v-slot="{ close, resolve }">
        <h2 class="text-lg font-semibold">Delete {{ name }}?</h2>
        <p class="mt-1 text-sm text-gray-500">This modal opened from code, without a route.</p>

        <div class="mt-4 flex justify-end gap-2">
            <button type="button" data-testid="cancel-delete" class="rounded-md border px-3 py-1.5 text-sm" @click="close">Cancel</button>
            <button type="button" data-testid="confirm-delete" class="rounded-md bg-red-600 px-3 py-1.5 text-sm text-white" @click="resolve(true)">
                Delete
            </button>
        </div>
    </Modal>
</template>
