<script setup>
import { Deferred, Modal } from '@inertiaui/modal-vue'

defineProps({
    invoice: { type: Object, required: true },
    lines: { type: Array, default: null },
})
</script>

<template>
    <Modal max-width="md" :title="invoice.number" :description="`Total ${invoice.total}`">
        <Deferred data="lines">
            <template #fallback>
                <div class="grid animate-pulse gap-3">
                    <div v-for="row in 3" :key="row" class="h-5 rounded bg-neutral-100 dark:bg-neutral-800" />
                </div>
            </template>

            <div class="divide-y divide-neutral-200 dark:divide-neutral-800">
                <div v-for="line in lines" :key="line.description" class="flex justify-between py-1.5">
                    <span>{{ line.description }}</span>
                    <span class="font-mono text-xs">{{ line.amount }}</span>
                </div>
            </div>
        </Deferred>
    </Modal>
</template>
