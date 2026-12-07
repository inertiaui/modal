<script setup>
import { Modal, ModalLink } from '@inertiaui/modal-vue'

defineProps({
    level: { type: Number, required: true },
    stack: { type: String, required: true },
    slideover: { type: Boolean, default: false },
})
</script>

<template>
    <Modal :title="`Level ${level}`" :description="`The modals beneath this one use the ${stack} style.`">
        <p class="muted">
            {{
                level < 3
                    ? 'Open the next level to stack another one on top. Closing it brings this one back.'
                    : 'This is the top of the stack. Close it to go back a level.'
            }}
        </p>

        <template #footer="{ close }">
            <button type="button" class="btn-outline" @click="close">Close</button>
            <ModalLink
                v-if="level < 3"
                :href="`/stack/${level + 1}?stack=${stack}&type=${slideover ? 'slideover' : 'modal'}`"
                :stack="stack"
                :slideover="slideover"
                class="btn-primary"
            >
                Open Level {{ level + 1 }}
            </ModalLink>
        </template>
    </Modal>
</template>
