<script setup>
import { ModalLink } from '@inertiaui/modal-vue'

import AppLayout from '../../components/AppLayout.vue'

defineProps({
    users: { type: Array, required: true },
})
</script>

<template>
    <AppLayout title="Users">
        <template #actions>
            <ModalLink href="/users/create" slideover class="btn-primary">Add User</ModalLink>
        </template>

        <div class="card divide-y divide-neutral-200 dark:divide-neutral-800">
            <div v-for="user in users" :key="user.id" class="flex items-center gap-3 px-4 py-2.5">
                <div class="flex size-8 items-center justify-center rounded-full bg-neutral-100 text-xs font-medium dark:bg-neutral-800">
                    {{
                        user.name
                            .split(' ')
                            .map((part) => part[0])
                            .join('')
                    }}
                </div>
                <div class="min-w-0 flex-1">
                    <div class="truncate font-medium">{{ user.name }}</div>
                    <div class="muted truncate text-xs">{{ user.email }}</div>
                </div>
                <ModalLink :href="`/users/${user.id}/edit`" class="btn-outline btn-sm">Edit</ModalLink>
            </div>
        </div>
    </AppLayout>
</template>
