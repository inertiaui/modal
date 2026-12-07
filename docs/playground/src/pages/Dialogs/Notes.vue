<script setup>
import { ModalLink } from '@inertiaui/modal-vue'

import AppLayout from '../../components/AppLayout.vue'

defineProps({
    notes: { type: Array, required: true },
})
</script>

<template>
    <AppLayout title="Notes" description="Type in the new note, then try to close the modal.">
        <template #actions>
            <ModalLink href="/notes/create" class="btn-primary">New Note</ModalLink>
        </template>

        <ul class="card divide-y divide-neutral-200 dark:divide-neutral-800">
            <li v-for="note in notes" :key="note.id" class="px-4 py-2.5">{{ note.body }}</li>
        </ul>
    </AppLayout>
</template>
