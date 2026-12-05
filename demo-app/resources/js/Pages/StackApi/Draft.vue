<script setup>
import { Link, useForm } from '@inertiajs/vue3'
import { Modal, useModal } from '@inertiaui/modal-vue'

const form = useForm({ title: '' })

useModal().guard(() => form.isDirty)
</script>

<template>
    <Modal>
        <h2 class="text-lg font-semibold">Write a draft</h2>
        <p class="mt-1 text-sm text-gray-500">Once you type a title, closing the modal, going back, or leaving the page asks first.</p>

        <label class="mt-4 block text-sm font-medium">
            Title
            <input v-model="form.title" name="title" data-testid="draft-title" class="mt-1 block w-full rounded-md border px-3 py-1.5" />
        </label>

        <div class="mt-4 flex justify-end">
            <Link href="/visit" data-testid="leave" class="rounded-md border px-3 py-1.5 text-sm">Leave to another page</Link>
        </div>
    </Modal>
</template>
