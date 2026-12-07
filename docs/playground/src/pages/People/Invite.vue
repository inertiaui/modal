<script setup>
import { useForm } from '@inertiajs/vue3'
import { Modal } from '@inertiaui/modal-vue'

import Field from '../../components/Field.vue'

defineProps({
    roles: { type: Array, required: true },
})

const form = useForm({ email: '', role: 'Editor' })
</script>

<template>
    <Modal title="Invite Member" description="We'll email them a link to join your team.">
        <form id="invite-member" class="grid gap-4" @submit.prevent="form.post('/people/invite')">
            <Field v-model="form.email" label="Email" type="email" :error="form.errors.email" />
            <div class="grid gap-2">
                <span class="label">Role</span>
                <div class="grid grid-cols-3 gap-1 rounded-md bg-neutral-100 p-1 dark:bg-neutral-900">
                    <button
                        v-for="role in roles"
                        :key="role.name"
                        type="button"
                        class="h-7 cursor-pointer rounded text-sm font-medium"
                        :class="form.role === role.name ? 'bg-white shadow-xs dark:bg-neutral-800' : 'muted'"
                        @click="form.role = role.name"
                    >
                        {{ role.name }}
                    </button>
                </div>
            </div>
        </form>

        <template #footer="{ close }">
            <button type="button" class="btn-outline" @click="close">Cancel</button>
            <button type="submit" form="invite-member" class="btn-primary" :disabled="form.processing">Send Invite</button>
        </template>
    </Modal>
</template>
