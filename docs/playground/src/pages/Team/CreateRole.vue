<script setup>
import { useForm } from '@inertiajs/vue3'
import { Modal } from '@inertiaui/modal-vue'

import Field from '../../components/Field.vue'

const form = useForm({ name: '' })
</script>

<template>
    <Modal title="New Role" description="Saving closes only this modal, and the member's modal selects the role.">
        <form id="create-role" class="grid gap-4" @submit.prevent="form.post('/roles')">
            <Field v-model="form.name" label="Name" :error="form.errors.name" />
        </form>

        <template #footer>
            <button type="submit" form="create-role" class="btn-primary" :disabled="form.processing">Create Role</button>
        </template>
    </Modal>
</template>
