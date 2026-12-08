<script setup>
import { useForm } from '@inertiajs/vue3'
import { Modal } from '@inertiaui/modal-vue'

defineProps({
    action: { type: String, default: '/issues/228' },
})

const form = useForm({ name: '' })
</script>

<template>
    <Modal>
        <h2 class="text-lg font-medium text-gray-900">Create something</h2>

        <form class="mt-4" @submit.prevent="form.post(action)">
            <input v-model="form.name" name="name" type="text" class="block w-full rounded-md border" />

            <p v-if="form.errors.name" data-testid="name-error" class="text-sm text-red-600">{{ form.errors.name }}</p>

            <button type="submit" class="mt-4">Create</button>
        </form>
    </Modal>
</template>
