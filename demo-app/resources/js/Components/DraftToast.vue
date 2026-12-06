<script setup>
import { onMounted, shallowRef } from 'vue'

defineEmits(['undo'])

const anchor = shallowRef(null)
const dialog = shallowRef(null)

// Rendered into the dialog, outside the panel, like a toast library that mounts its own region there
onMounted(() => (dialog.value = anchor.value.closest('.im-dialog')))
</script>

<template>
    <span ref="anchor" hidden />

    <Teleport v-if="dialog" :to="dialog">
        <div
            data-inertiaui-portal
            data-testid="toast"
            class="fixed bottom-4 left-4 z-10 flex items-center gap-3 rounded-md bg-gray-900 px-4 py-2 text-sm text-white shadow-lg"
        >
            Draft saved
            <button type="button" data-testid="undo-toast" class="font-medium underline" @click="$emit('undo')">Undo</button>
        </div>
    </Teleport>
</template>
