<script setup>
import { useForm } from '@inertiajs/vue3'
import { Modal, ModalLink, useModal } from '@inertiaui/modal-vue'

import Field from '../../components/Field.vue'

const props = defineProps({
    member: { type: Object, required: true },
    roles: { type: Array, required: true },
})

const form = useForm({ name: props.member.name, role_id: props.member.role_id })
const modal = useModal()

// The role modal closes with the role it created: reload the roles and select it
function selectRole({ result }) {
    if (result) {
        modal.reload({ only: ['roles'], onSuccess: () => (form.role_id = result.id) })
    }
}
</script>

<template>
    <Modal max-width="md" title="Edit Member">
        <form id="edit-member" class="grid gap-4" @submit.prevent="form.put(`/team/${member.id}`)">
            <Field v-model="form.name" label="Name" :error="form.errors.name" />

            <div class="grid gap-2">
                <span class="label">Role</span>
                <div class="flex gap-2">
                    <select v-model="form.role_id" class="input" aria-label="Role">
                        <option v-for="role in roles" :key="role.id" :value="role.id">{{ role.name }}</option>
                    </select>
                    <ModalLink href="/roles/create" max-width="sm" class="btn-outline shrink-0" @close="selectRole">New Role</ModalLink>
                </div>
            </div>
        </form>

        <template #footer="{ close }">
            <button type="button" class="btn-outline" @click="close">Cancel</button>
            <button type="submit" form="edit-member" class="btn-primary" :disabled="form.processing">Save</button>
        </template>
    </Modal>
</template>
