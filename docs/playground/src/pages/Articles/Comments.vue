<script setup>
import { Modal } from '@inertiaui/modal-vue'

defineProps({
    comments: { type: Array, required: true },
})

const initials = (name) =>
    name
        .split(' ')
        .map((part) => part[0])
        .join('')
</script>

<template>
    <Modal title="Comments" :description="`${comments.length} people joined the conversation.`">
        <div class="grid gap-5">
            <div v-for="comment in comments" :key="comment.id" class="flex gap-3">
                <div class="flex size-8 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-xs font-medium dark:bg-neutral-800">
                    {{ initials(comment.name) }}
                </div>
                <div class="grid gap-1">
                    <div class="flex items-baseline gap-2">
                        <span class="font-medium">{{ comment.name }}</span>
                        <span class="muted text-xs">{{ comment.time }}</span>
                    </div>
                    <p class="leading-relaxed text-neutral-700 dark:text-neutral-300">{{ comment.body }}</p>
                </div>
            </div>
        </div>
    </Modal>
</template>
