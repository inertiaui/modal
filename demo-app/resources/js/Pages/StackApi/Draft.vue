<script setup>
import { Link, useForm } from '@inertiajs/vue3'
import { Modal, useModal } from '@inertiaui/modal-vue'

const form = useForm({ title: '' })
const { guard, closeOnSuccess } = useModal()

guard(() => form.isDirty)

function save() {
    form.post('/stack-api/drafts', closeOnSuccess({ preserveScroll: true, result: () => form.title }))
}
</script>

<template>
    <Modal>
        <h2 class="text-lg font-semibold">Write a draft</h2>
        <p class="mt-1 text-sm text-gray-500">
            Once you type a title, closing the modal, going back, or leaving the page asks first. Saving closes it without asking.
        </p>

        <form class="mt-4" @submit.prevent="save">
            <label class="block text-sm font-medium">
                Title
                <input v-model="form.title" name="title" data-testid="draft-title" class="mt-1 block w-full rounded-md border px-3 py-1.5" />
            </label>

            <p v-if="form.errors.title" data-testid="draft-error" class="mt-1 text-sm text-red-600">{{ form.errors.title }}</p>

            <div class="mt-4 flex justify-end gap-2">
                <Link href="/visit" data-testid="leave" class="rounded-md border px-3 py-1.5 text-sm">Leave to another page</Link>
                <button type="submit" data-testid="save-draft" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white">Save draft</button>
            </div>
        </form>
    </Modal>
</template>
