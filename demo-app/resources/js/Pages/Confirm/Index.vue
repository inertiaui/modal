<script setup>
import { alert, confirm, Modal, ModalLink } from '@inertiaui/modal-vue'
import { ref } from 'vue'

import Container from '../Container.vue'

const result = ref('none')

async function deleteUser() {
    result.value = 'asking'

    const confirmed = await confirm({
        title: 'Delete Wade Warren?',
        description: "This permanently deletes the user and their posts. You can't undo this.",
        confirmText: 'Delete',
        variant: 'destructive',
    })

    result.value = confirmed ? 'deleted' : 'kept'
}

async function archiveProject() {
    result.value = 'asking'
    result.value = (await confirm('Archive the project?')) ? 'archived' : 'unchanged'
}

async function exportUsers() {
    result.value = 'asking'

    await alert({ title: 'Export started', description: "We'll email you once the export is ready." })

    result.value = 'alert dismissed'
}
</script>

<template>
    <Container>
        <h2 class="text-lg font-medium text-gray-900">Confirm and alert</h2>

        <p class="mt-1 text-sm text-gray-500">Promise-based dialogs, a ModalLink that asks first, and the dialog that guards ask with.</p>

        <div class="mt-4 flex flex-wrap gap-2">
            <button type="button" data-testid="delete-user" class="rounded-md bg-red-100 px-2 py-1 text-xs font-medium text-red-600" @click="deleteUser">
                Delete Wade
            </button>

            <button
                type="button"
                data-testid="archive-project"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                @click="archiveProject"
            >
                Archive project
            </button>

            <button
                type="button"
                data-testid="export-users"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                @click="exportUsers"
            >
                Export users
            </button>

            <ModalLink
                href="/confirm/invite"
                :confirm="{ title: 'Invite Wade Warren?', description: 'We\'ll email an invitation to wade@example.com.', confirmText: 'Continue' }"
                data-testid="invite"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
            >
                Invite Wade
            </ModalLink>

            <ModalLink
                href="#notes"
                confirm="Open the notes?"
                data-testid="open-notes"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
            >
                Notes
            </ModalLink>
        </div>

        <dl class="mt-4 text-sm">
            <dt class="mr-1 inline font-medium">Result:</dt>
            <dd class="inline" data-testid="result">{{ result }}</dd>
        </dl>
    </Container>

    <Modal name="notes" title="Notes">
        <p class="text-sm">Wade prefers email over phone calls.</p>
    </Modal>
</template>
