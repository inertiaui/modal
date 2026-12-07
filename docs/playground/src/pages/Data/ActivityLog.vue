<script setup>
import { InfiniteScroll, Modal } from '@inertiaui/modal-vue'

defineProps({
    events: { type: Object, required: true },
})
</script>

<template>
    <Modal title="Activity Log">
        <InfiniteScroll data="events">
            <div class="divide-y divide-neutral-200 dark:divide-neutral-800">
                <div v-for="event in events.data" :key="event.id" class="py-2">
                    <div class="font-medium">{{ event.description }}</div>
                    <div class="muted text-xs">#{{ event.id }}, {{ event.time }}</div>
                </div>
            </div>

            <template #loading>
                <p class="muted py-3 text-center text-xs">Loading more events...</p>
            </template>
        </InfiniteScroll>
    </Modal>
</template>
