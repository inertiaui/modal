<script setup>
import { Modal, ModalLink } from '@inertiaui/modal-vue'

defineProps({
    contact: { type: Object, required: true },
})
</script>

<template>
    <Modal max-width="md" :title="contact.name" :description="contact.company">
        <dl class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            <dt class="muted">Email</dt>
            <dd>{{ contact.email }}</dd>
            <dt class="muted">URL</dt>
            <dd class="font-mono text-xs">/contacts/{{ contact.id }}</dd>
        </dl>

        <template #footer>
            <ModalLink navigate :href="`/contacts/${contact.id}/edit`" class="btn-primary">Edit Contact</ModalLink>
        </template>
    </Modal>
</template>
