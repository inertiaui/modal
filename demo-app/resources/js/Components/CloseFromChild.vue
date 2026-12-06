<script setup>
import { useModal } from '@inertiaui/modal-vue'

const modal = useModal()
</script>

<template>
    <button type="button" data-testid="close-from-child" @click="modal.close()">Close from a child component</button>
</template>
