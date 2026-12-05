<script setup>
import { Modal } from '@inertiaui/modal-vue'
import { ref } from 'vue'

import RolePopover from '../../Components/RolePopover.vue'

const role = ref(null)
</script>

<template>
    <Modal>
        <h2 class="text-lg font-medium text-gray-900">Popover</h2>

        <RolePopover v-model="role" />

        <p data-testid="selected-role">Selected: {{ role ?? 'none' }}</p>
    </Modal>
</template>
