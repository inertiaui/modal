<script setup>
import { ModalLink } from '@inertiaui/modal-vue'

import AppLayout from '../../components/AppLayout.vue'

defineProps({
    contacts: { type: Array, required: true },
})
</script>

<template>
    <AppLayout title="Contacts" description="These modals get their own URL. Use Back and Forward above, or reload while a modal is open.">
        <div class="card divide-y divide-neutral-200 dark:divide-neutral-800">
            <div v-for="contact in contacts" :key="contact.id" class="flex items-center gap-3 px-4 py-2.5">
                <div class="min-w-0 flex-1">
                    <div class="truncate font-medium">{{ contact.name }}</div>
                    <div class="muted text-xs">{{ contact.company }}</div>
                </div>
                <ModalLink navigate :href="`/contacts/${contact.id}`" class="btn-outline btn-sm">View</ModalLink>
            </div>
        </div>
    </AppLayout>
</template>
