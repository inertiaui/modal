<script setup>
import { ModalLink } from '@inertiaui/modal-vue'

import AppLayout from '../../components/AppLayout.vue'

defineProps({
    members: { type: Array, required: true },
})
</script>

<template>
    <AppLayout title="Team" description="Edit a member, then add a role from the member's modal.">
        <div class="card divide-y divide-neutral-200 dark:divide-neutral-800">
            <div v-for="member in members" :key="member.id" class="flex items-center gap-3 px-4 py-2.5">
                <div class="min-w-0 flex-1">
                    <div class="truncate font-medium">{{ member.name }}</div>
                    <div class="muted text-xs">{{ member.role }}</div>
                </div>
                <ModalLink :href="`/team/${member.id}/edit`" class="btn-outline btn-sm">Edit</ModalLink>
            </div>
        </div>
    </AppLayout>
</template>
