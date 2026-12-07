<script setup>
import { Modal } from '@inertiaui/modal-vue'
</script>

<template>
    <Modal>
        <h2 class="text-lg font-medium text-gray-900">Autofocus</h2>

        <button type="button" class="mt-4">A button before the field</button>

        <input type="text" autofocus data-testid="autofocus-input" placeholder="Focused when the modal opens" class="mt-4 block w-full rounded-md border" />
    </Modal>
</template>
