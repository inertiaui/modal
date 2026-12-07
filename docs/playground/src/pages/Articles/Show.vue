<script setup>
import { ModalLink } from '@inertiaui/modal-vue'

import AppLayout from '../../components/AppLayout.vue'

defineProps({
    article: { type: Object, required: true },
    comments: { type: Number, required: true },
})
</script>

<template>
    <AppLayout :title="article.title" :description="`${article.author} · ${article.readingTime}`">
        <template #actions>
            <ModalLink :href="`/articles/${article.id}/comments`" slideover class="btn-outline btn-sm">Comments ({{ comments }})</ModalLink>
            <ModalLink :href="`/articles/${article.id}/share`" sheet-below="sm" class="btn-primary btn-sm">Share</ModalLink>
        </template>

        <article class="grid gap-3 leading-relaxed text-neutral-700 dark:text-neutral-300">
            <p v-for="(paragraph, index) in article.body" :key="index">{{ paragraph }}</p>
        </article>
    </AppLayout>
</template>
