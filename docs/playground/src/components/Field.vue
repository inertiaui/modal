<script setup>
defineProps({
    label: { type: String, required: true },
    error: { type: String, default: null },
    type: { type: String, default: 'text' },
})

const model = defineModel({ type: String })
</script>

<template>
    <label class="grid gap-2">
        <span class="label">{{ label }}</span>
        <input v-model="model" :type="type" class="input" :aria-invalid="error ? 'true' : undefined" />
        <span v-if="error" class="text-sm text-red-600 dark:text-red-500">{{ error }}</span>
    </label>
</template>
