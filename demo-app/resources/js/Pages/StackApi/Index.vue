<script setup>
import { Modal, ModalLink, visitModal } from '@inertiaui/modal-vue'
import { ref } from 'vue'

import ConfirmDelete from '../../Components/ConfirmDelete.vue'
import Container from '../Container.vue'

const teamResult = ref(null)
const deleteResult = ref(null)
const draftResult = ref(null)

async function deleteWade() {
    const modal = await visitModal(ConfirmDelete, { props: { name: 'Wade Warren' } })
    const { result } = await modal.closed

    deleteResult.value = result ? 'deleted' : 'kept'
}
</script>

<template>
    <Container>
        <h2 class="text-lg font-medium text-gray-900">Stack API</h2>

        <p class="mt-1 text-sm text-gray-500">Results from closed modals, closing several levels, unsaved changes, instant modals, and kept local modals.</p>

        <div class="mt-4 flex flex-wrap gap-2">
            <ModalLink
                href="/stack-api/team"
                data-testid="open-team"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                @close="({ result }) => (teamResult = result ?? null)"
            >
                Edit team
            </ModalLink>

            <ModalLink
                href="/stack-api/draft"
                navigate
                data-testid="open-draft"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                @close="({ result }) => (draftResult = result ?? null)"
            >
                Write a draft
            </ModalLink>

            <ModalLink
                href="/stack-api/slow"
                instant
                max-width="xl"
                data-testid="open-slow"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
            >
                Open instantly
            </ModalLink>

            <ModalLink
                href="/stack-api/expired"
                instant
                data-testid="open-expired"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
            >
                Open with an expired session
            </ModalLink>

            <ModalLink href="#filters" data-testid="open-filters" class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
                Filters
            </ModalLink>

            <button type="button" data-testid="delete-wade" class="rounded-md bg-red-100 px-2 py-1 text-xs font-medium text-red-600" @click="deleteWade">
                Delete Wade
            </button>
        </div>

        <dl class="mt-4 space-y-1 text-sm">
            <div>
                <dt class="inline font-medium">Team result:</dt>
                <dd class="inline" data-testid="team-result">{{ teamResult ? JSON.stringify(teamResult) : 'none' }}</dd>
            </div>
            <div>
                <dt class="inline font-medium">Delete result:</dt>
                <dd class="inline" data-testid="delete-result">{{ deleteResult ?? 'none' }}</dd>
            </div>
            <div>
                <dt class="inline font-medium">Saved draft:</dt>
                <dd class="inline" data-testid="draft-result">{{ draftResult ?? 'none' }}</dd>
            </div>
        </dl>
    </Container>

    <Modal name="filters" keep-mounted v-slot="{ close }">
        <h2 class="text-lg font-semibold">Filters</h2>
        <p class="mt-1 text-sm text-gray-500">What you type stays when you close and reopen this modal.</p>

        <label class="mt-4 block text-sm font-medium">
            Search
            <input name="search" data-testid="filter-search" class="mt-1 block w-full rounded-md border px-3 py-1.5" />
        </label>

        <div class="mt-4 flex justify-end">
            <button type="button" data-testid="filters-done" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" @click="close">Done</button>
        </div>
    </Modal>
</template>
