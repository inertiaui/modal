<script setup>
import { useModal } from '@inertiaui/modal-vue'

const modal = useModal()

if (modal) {
    // The state of useModal() is computed, so it stays live when destructured
    const { props } = modal
    console.log(props.value.roles)
}
</script>

<template>
    <div v-if="modal">
        <button @click="modal.close()">Close Modal with index {{ modal.index.value }}</button>
    </div>
</template>
