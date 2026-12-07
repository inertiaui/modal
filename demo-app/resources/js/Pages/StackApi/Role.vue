<script setup>
import { useForm } from '@inertiajs/vue3'
import { Modal } from '@inertiaui/modal-vue'

const props = defineProps({ levels: Number })

const form = useForm({ name: '', levels: props.levels })
</script>

<template>
    <Modal>
        <h2 class="text-lg font-semibold">Choose role</h2>

        <form class="mt-4" @submit.prevent="form.post('/stack-api/roles')">
            <label class="block text-sm font-medium">
                Name
                <input v-model="form.name" name="name" data-testid="role-name" class="mt-1 block w-full rounded-md border px-3 py-1.5" />
            </label>

            <p v-if="form.errors.name" data-testid="role-error" class="mt-1 text-sm text-red-600">{{ form.errors.name }}</p>

            <div class="mt-4 flex justify-end">
                <button type="submit" data-testid="save-role" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white">Save role</button>
            </div>
        </form>
    </Modal>
</template>
