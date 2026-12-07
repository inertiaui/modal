<script setup>
import { alert, confirm } from '@inertiaui/modal-vue'
import { ref } from 'vue'

import AppLayout from '../../components/AppLayout.vue'

const answer = ref(null)

async function deleteUser() {
    const confirmed = await confirm({
        title: 'Delete Liam Carter?',
        description: "This permanently deletes the user and their posts. You can't undo this.",
        confirmText: 'Delete',
        variant: 'destructive',
    })

    answer.value = confirmed ? 'confirm() resolved to true' : 'confirm() resolved to false'
}

async function exportUsers() {
    await alert({ title: 'Export started', description: "We'll email you once the export is ready." })

    answer.value = 'alert() resolved once you dismissed it'
}
</script>

<template>
    <AppLayout title="Confirm and Alert" description="Both dialogs look like your modals, and resolve once the user answers.">
        <div class="flex flex-wrap gap-2">
            <button type="button" class="btn-destructive" @click="deleteUser">Delete User</button>
            <button type="button" class="btn-outline" @click="exportUsers">Export Users</button>
        </div>
        <p v-if="answer" class="muted font-mono text-xs">{{ answer }}</p>
    </AppLayout>
</template>
