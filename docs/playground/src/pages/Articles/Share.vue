<script setup>
import { Modal } from '@inertiaui/modal-vue'

defineProps({
    article: { type: Object, required: true },
})

// Lucide icons, drawn with paths only.
const targets = [
    {
        label: 'Copy Link',
        paths: ['M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71', 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71'],
    },
    {
        label: 'Email',
        paths: ['M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z', 'm22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7'],
    },
    { label: 'Messages', paths: ['M7.9 20A9 9 0 1 0 4 16.1L2 22Z'] },
    { label: 'More', paths: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'] },
]
</script>

<template>
    <Modal title="Share Article" :description="article.title">
        <div class="grid grid-cols-4 gap-2">
            <button v-for="target in targets" :key="target.label" type="button" class="flex cursor-pointer flex-col items-center gap-2 text-xs font-medium">
                <span class="flex size-12 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800">
                    <svg
                        viewBox="0 0 24 24"
                        class="size-5"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                    >
                        <path v-for="path in target.paths" :key="path" :d="path" />
                    </svg>
                </span>
                {{ target.label }}
            </button>
        </div>

        <div class="mt-5 flex gap-2">
            <input readonly class="input" :value="`example.test/articles/${article.id}`" aria-label="Link" />
            <button type="button" class="btn-outline">Copy</button>
        </div>
    </Modal>
</template>
