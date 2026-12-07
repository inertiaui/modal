<script setup lang="ts">
import { useModal } from '@inertiaui/modal-vue'

defineProps<{ message: string }>()

// Modal content, rendered by the modal stack inside Inertia's App.
const modal = useModal()
</script>

<template>
    <div data-testid="modal-greet" style="padding: 24px">
        <p data-testid="modal-message">{{ message }}</p>
        <button type="button" data-testid="close-modal" @click="modal?.close()">Close</button>
    </div>
</template>
