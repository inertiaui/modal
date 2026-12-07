<script setup>
import { Modal } from '@inertiaui/modal-vue'
</script>

<template>
    <Modal max-width="md" title="Invite Member" description="The parts keep their default classes, apart from the ones the preset replaces.">
        <label class="grid gap-2">
            <span class="label">Email</span>
            <input type="email" class="input" placeholder="liam@example.com" />
        </label>

        <template #footer="{ close }">
            <button type="button" class="btn-outline" @click="close">Cancel</button>
            <button type="button" class="btn-primary" @click="close">Send Invite</button>
        </template>
    </Modal>
</template>
