<script setup>
import { useForm } from '@inertiajs/vue3'
import { Modal } from '@inertiaui/modal-vue'

import Field from '../../components/Field.vue'

const form = useForm({ name: '', email: '' })
</script>

<template>
    <Modal title="Add User" description="The new user shows in the list once you save.">
        <form id="create-user" class="grid gap-4" @submit.prevent="form.post('/users')">
            <Field v-model="form.name" label="Name" :error="form.errors.name" />
            <Field v-model="form.email" label="Email" type="email" :error="form.errors.email" />
        </form>

        <template #footer>
            <button type="submit" form="create-user" class="btn-primary" :disabled="form.processing">Add User</button>
        </template>
    </Modal>
</template>
