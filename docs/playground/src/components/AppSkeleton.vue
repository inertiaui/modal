<template>
    <!-- The app's layout with an empty body, beneath a modal on a direct visit until the page beneath it loads -->
    <div class="flex min-h-screen flex-col">
        <header class="flex h-12 shrink-0 items-center gap-2 border-b border-neutral-200 px-4 dark:border-neutral-800">
            <span
                class="flex size-6 items-center justify-center rounded-md bg-neutral-900 text-xs font-semibold text-white dark:bg-neutral-50 dark:text-neutral-900"
                >A</span
            >
            <span class="font-semibold">Acme</span>
        </header>
        <main class="grid animate-pulse gap-3 p-4">
            <div class="h-5 w-32 rounded bg-neutral-100 dark:bg-neutral-800" />
            <div class="h-40 rounded-xl bg-neutral-100 dark:bg-neutral-800" />
        </main>
    </div>
</template>
