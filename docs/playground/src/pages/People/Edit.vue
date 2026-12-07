<script setup>
import { useForm } from '@inertiajs/vue3'
import { Modal, ModalLink } from '@inertiaui/modal-vue'

import Field from '../../components/Field.vue'

const props = defineProps({
    member: { type: Object, required: true },
})

const form = useForm({ name: props.member.name, email: props.member.email })
</script>

<template>
    <Modal max-width="md" title="Edit Member" description="Change their details, or give them another role.">
        <template #default="{ reload }">
            <form id="edit-member" class="grid gap-4" @submit.prevent="form.put(`/people/${member.id}`)">
                <Field v-model="form.name" label="Name" :error="form.errors.name" />
                <Field v-model="form.email" label="Email" type="email" :error="form.errors.email" />
                <div class="grid gap-2">
                    <span class="label">Role</span>
                    <div class="flex h-9 items-center justify-between rounded-md border border-neutral-200 pr-1 pl-3 shadow-xs dark:border-neutral-800">
                        <span>{{ member.role }}</span>
                        <ModalLink :href="`/people/${member.id}/role`" class="btn-outline btn-sm h-7" @close="reload({ only: ['member'] })">Change</ModalLink>
                    </div>
                </div>
            </form>
        </template>

        <template #footer="{ close }">
            <button type="button" class="btn-outline" @click="close">Cancel</button>
            <button type="submit" form="edit-member" class="btn-primary" :disabled="form.processing">Save</button>
        </template>
    </Modal>
</template>
