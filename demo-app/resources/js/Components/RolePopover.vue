<script setup>
import { useModal } from '@inertiaui/modal-vue'
import { ref } from 'vue'

const role = defineModel()
const modal = useModal()
const open = ref(false)

function choose(value) {
    role.value = value
    open.value = false
}
</script>

<template>
    <button type="button" data-testid="popover-trigger" class="mt-4" @click="open = !open">Choose a role</button>

    <!-- Rendered into the dialog, like a shadcn popover, so it shows above a native dialog -->
    <Teleport v-if="open" :to="modal?.portalContainer.value ?? 'body'">
        <div data-testid="popover" class="fixed top-4 left-4 z-50 rounded-md border bg-white p-2 shadow">
            <button v-for="value in ['Admin', 'Editor']" :key="value" type="button" class="block" @click="choose(value)">{{ value }}</button>
        </div>
    </Teleport>
</template>
