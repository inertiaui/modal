<script setup>
defineProps({
    label: { type: String, required: true },
    options: { type: Array, required: true },
})

const model = defineModel({ type: String, required: true })
</script>

<template>
    <div class="flex flex-wrap items-center gap-2">
        <span class="muted w-20 shrink-0 text-xs font-medium">{{ label }}</span>
        <div role="radiogroup" :aria-label="label" class="inline-flex rounded-lg bg-neutral-100 p-1 dark:bg-neutral-800">
            <button
                v-for="option in options"
                :key="option"
                type="button"
                role="radio"
                :aria-checked="model === option"
                class="h-7 cursor-pointer rounded-md px-3 text-xs font-medium text-neutral-600 transition-colors aria-checked:bg-white aria-checked:text-neutral-950 aria-checked:shadow-xs dark:text-neutral-400 dark:aria-checked:bg-neutral-950 dark:aria-checked:text-neutral-50"
                @click="model = option"
            >
                {{ option }}
            </button>
        </div>
    </div>
</template>
