<script setup>
import { useForm } from '@inertiajs/vue3'
import { Modal } from '@inertiaui/modal-vue'

const props = defineProps({
    member: { type: Object, required: true },
    roles: { type: Array, required: true },
})

const form = useForm({ role: props.member.role })
</script>

<template>
    <Modal max-width="md" title="Change Role" :description="`Choose what ${member.name} can do.`">
        <form id="change-role" class="grid gap-2" @submit.prevent="form.put(`/people/${member.id}/role`)">
            <label
                v-for="role in roles"
                :key="role.name"
                class="flex cursor-pointer items-start gap-3 rounded-lg border border-neutral-200 p-3 has-checked:border-neutral-900 has-checked:bg-neutral-50 dark:border-neutral-800 dark:has-checked:border-neutral-300 dark:has-checked:bg-neutral-900"
            >
                <input v-model="form.role" type="radio" name="role" :value="role.name" class="mt-0.5 accent-neutral-900 dark:accent-neutral-50" />
                <span class="grid gap-0.5">
                    <span class="font-medium">{{ role.name }}</span>
                    <span class="muted text-xs">{{ role.description }}</span>
                </span>
            </label>
        </form>

        <template #footer="{ close }">
            <button type="button" class="btn-outline" @click="close">Cancel</button>
            <button type="submit" form="change-role" class="btn-primary" :disabled="form.processing">Save Role</button>
        </template>
    </Modal>
</template>
