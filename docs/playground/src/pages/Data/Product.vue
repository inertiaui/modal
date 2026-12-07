<script setup>
import { Modal } from '@inertiaui/modal-vue'

defineProps({
    product: { type: Object, required: true },
})
</script>

<template>
    <Modal max-width="md" :title="product.name" description="In stock, ships within two days.">
        <div class="flex aspect-[2/1] items-center justify-center rounded-md bg-neutral-100 text-4xl dark:bg-neutral-800">
            {{ ['💡', '📓', '🎒'][product.id - 1] }}
        </div>

        <template #footer="{ close }">
            <button type="button" class="btn-primary" @click="close">Add to Cart</button>
        </template>
    </Modal>
</template>
