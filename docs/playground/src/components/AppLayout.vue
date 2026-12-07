<script setup>
defineProps({
    title: { type: String, required: true },
    description: { type: String, default: null },
})
</script>

<template>
    <div class="flex min-h-screen flex-col">
        <header class="flex h-12 shrink-0 items-center gap-2 border-b border-neutral-200 px-4 dark:border-neutral-800">
            <span
                class="flex size-6 items-center justify-center rounded-md bg-neutral-900 text-xs font-semibold text-white dark:bg-neutral-50 dark:text-neutral-900"
                >A</span
            >
            <span class="font-semibold">Acme</span>
        </header>
        <main class="flex flex-1 flex-col gap-4 p-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 class="text-base font-semibold tracking-tight">{{ title }}</h1>
                    <p v-if="description" class="muted">{{ description }}</p>
                </div>
                <div class="flex flex-wrap gap-2">
                    <slot name="actions" />
                </div>
            </div>
            <slot />
        </main>
    </div>
</template>
