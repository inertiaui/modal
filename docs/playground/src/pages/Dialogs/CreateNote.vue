<script setup>
import { useForm } from '@inertiajs/vue3'
import { Modal, useModal } from '@inertiaui/modal-vue'

const form = useForm({ body: '' })

useModal().guard(() => form.isDirty)
</script>

<template>
    <Modal title="New Note" description="With text in the field, the close button, Esc, and a click outside ask first.">
        <form id="create-note" class="grid gap-2" @submit.prevent="form.post('/notes')">
            <textarea v-model="form.body" rows="3" class="input h-auto py-2" aria-label="Note" :aria-invalid="form.errors.body ? 'true' : undefined" />
            <span v-if="form.errors.body" class="text-sm text-red-600 dark:text-red-500">{{ form.errors.body }}</span>
        </form>

        <template #footer>
            <button type="submit" form="create-note" class="btn-primary" :disabled="form.processing">Save Note</button>
        </template>
    </Modal>
</template>
