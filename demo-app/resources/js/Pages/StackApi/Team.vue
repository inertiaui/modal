<script setup>
import { Modal, ModalLink } from '@inertiaui/modal-vue'
import { ref } from 'vue'

const role = ref(null)
const member = ref(null)
</script>

<template>
    <Modal v-slot="{ resolve }">
        <h2 class="text-lg font-semibold">Edit team</h2>
        <p class="mt-1 text-sm text-gray-500">A role or member you add in a nested modal comes back here.</p>

        <dl class="mt-4 space-y-1 text-sm">
            <div>
                <dt class="inline font-medium">Role:</dt>
                <dd class="inline" data-testid="team-role">{{ role ?? 'none' }}</dd>
            </div>
            <div>
                <dt class="inline font-medium">Member:</dt>
                <dd class="inline" data-testid="team-member">{{ member ?? 'none' }}</dd>
            </div>
        </dl>

        <div class="mt-4 flex justify-end gap-2">
            <ModalLink
                href="/stack-api/role"
                data-testid="choose-role"
                class="rounded-md border px-3 py-1.5 text-sm"
                @close="({ result }) => result && (role = result.name)"
            >
                Choose role
            </ModalLink>

            <ModalLink
                href="/stack-api/member"
                data-testid="add-member"
                class="rounded-md border px-3 py-1.5 text-sm"
                @close="({ result }) => result && (member = result.name)"
            >
                Add member
            </ModalLink>

            <button
                type="button"
                data-testid="team-done"
                class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white"
                @click="resolve({ team: 'Acme', role })"
            >
                Done
            </button>
        </div>
    </Modal>
</template>
