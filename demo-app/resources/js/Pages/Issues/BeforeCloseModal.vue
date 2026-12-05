<script setup>
import { Modal, useModal } from '@inertiaui/modal-vue'
import { ref } from 'vue'

const modal = useModal()
const unsaved = ref(false)
const keptOpen = ref(null)

modal.onBeforeClose(({ reason, cancelable }) => {
    if (cancelable && unsaved.value) {
        keptOpen.value = reason

        return false
    }
})
</script>

<template>
    <Modal>
        <h2 class="text-lg font-medium text-gray-900">Before close</h2>

        <label class="mt-4 flex items-center gap-2">
            <input v-model="unsaved" type="checkbox" data-testid="unsaved" />
            I have unsaved changes
        </label>

        <p v-if="keptOpen" data-testid="kept-open">Kept open after: {{ keptOpen }}</p>
    </Modal>
</template>
