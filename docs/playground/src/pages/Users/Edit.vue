<script setup>
import { useForm } from '@inertiajs/vue3'
import { Modal } from '@inertiaui/modal-vue'

import Field from '../../components/Field.vue'

const props = defineProps({
    user: { type: Object, required: true },
})

const form = useForm({ name: props.user.name, email: props.user.email })
</script>

<template>
    <Modal max-width="md" title="Edit User" description="Clear a field and save to see a validation error.">
        <form id="edit-user" class="grid gap-4" @submit.prevent="form.put(`/users/${user.id}`)">
            <Field v-model="form.name" label="Name" :error="form.errors.name" />
            <Field v-model="form.email" label="Email" type="email" :error="form.errors.email" />
        </form>

        <template #footer="{ close }">
            <button type="button" class="btn-outline" @click="close">Cancel</button>
            <button type="submit" form="edit-user" class="btn-primary" :disabled="form.processing">Save</button>
        </template>
    </Modal>
</template>
