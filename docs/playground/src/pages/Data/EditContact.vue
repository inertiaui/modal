<script setup>
import { useForm } from '@inertiajs/vue3'
import { Modal } from '@inertiaui/modal-vue'

import Field from '../../components/Field.vue'

const props = defineProps({
    contact: { type: Object, required: true },
})

const form = useForm({ name: props.contact.name, company: props.contact.company })
</script>

<template>
    <Modal max-width="md" title="Edit Contact" description="Back closes this modal, and Forward opens it again.">
        <form id="edit-contact" class="grid gap-4" @submit.prevent="form.put(`/contacts/${contact.id}`)">
            <Field v-model="form.name" label="Name" :error="form.errors.name" />
            <Field v-model="form.company" label="Company" />
        </form>

        <template #footer="{ close }">
            <button type="button" class="btn-outline" @click="close">Cancel</button>
            <button type="submit" form="edit-contact" class="btn-primary" :disabled="form.processing">Save</button>
        </template>
    </Modal>
</template>
