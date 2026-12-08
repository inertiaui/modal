<script setup>
import { useForm } from '@inertiajs/vue3'
import { Deferred, Modal } from '@inertiaui/modal-vue'
import { ref } from 'vue'

defineProps({
    roles: String,
    saved: String,
    errors: Object,
})

const form = useForm({ name: '' })
const reloaded = ref(false)
</script>

<template>
    <Modal #default="{ reload }">
        <h2 class="text-lg font-medium text-gray-900">Edit the team</h2>

        <Deferred data="roles">
            <template #fallback>
                <p data-testid="roles">Loading roles...</p>
            </template>

            <p data-testid="roles">{{ roles }}</p>
        </Deferred>

        <p v-if="saved" data-testid="saved">Saved {{ saved }}</p>
        <p v-if="errors?.name" data-testid="name-error">{{ errors.name }}</p>
        <p v-if="reloaded" data-testid="reloaded">Reloaded</p>

        <button type="button" class="mt-4 underline" @click="reload({ onSuccess: () => (reloaded = true) })">Reload</button>

        <form class="mt-4" @submit.prevent="form.post('/issues/309/edit')">
            <input v-model="form.name" name="name" type="text" class="block w-full rounded-md border" />

            <button type="submit" class="mt-4">Save</button>
        </form>
    </Modal>
</template>
