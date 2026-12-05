<script setup>
import { Modal, ModalLink } from '@inertiaui/modal-vue'
</script>

<template>
    <Modal>
        <h2 class="text-lg font-semibold">Add member</h2>
        <p class="mt-1 text-sm text-gray-500">Saving the role closes the role modal and this one, and the team receives the role.</p>

        <div class="mt-4 flex justify-end">
            <ModalLink href="/stack-api/role?levels=2" data-testid="member-role" class="rounded-md border px-3 py-1.5 text-sm"
                >Choose a role and finish</ModalLink
            >
        </div>
    </Modal>
</template>
