<script setup>
import { ModalLink } from '@inertiaui/modal-vue'

import AppLayout from '../../components/AppLayout.vue'

defineProps({
    members: { type: Array, required: true },
})

const initials = (name) =>
    name
        .split(' ')
        .map((part) => part[0])
        .join('')
</script>

<template>
    <AppLayout title="Team" description="Invite people to your team and choose what they can do.">
        <template #actions>
            <ModalLink href="/people/invite" slideover class="btn-primary">Invite Member</ModalLink>
        </template>

        <div class="card divide-y divide-neutral-200 dark:divide-neutral-800">
            <div v-for="member in members" :key="member.id" class="flex items-center gap-3 px-4 py-2.5">
                <div class="flex size-8 items-center justify-center rounded-full bg-neutral-100 text-xs font-medium dark:bg-neutral-800">
                    {{ initials(member.name) }}
                </div>
                <div class="min-w-0 flex-1">
                    <div class="truncate font-medium">{{ member.name }}</div>
                    <div class="muted truncate text-xs">{{ member.email }}</div>
                </div>
                <span class="rounded-full border border-neutral-200 px-2 py-0.5 text-xs font-medium dark:border-neutral-800">{{ member.role }}</span>
                <ModalLink v-if="member.role !== 'Owner'" :href="`/people/${member.id}/edit`" class="btn-outline btn-sm">Edit</ModalLink>
                <span v-else class="btn-outline btn-sm invisible" aria-hidden="true">Edit</span>
            </div>
        </div>
    </AppLayout>
</template>
