<script setup>
import { Modal, ModalLink } from '@inertiaui/modal-vue'

import CloseFromChild from '../../Components/CloseFromChild.vue'
import Container from '../Container.vue'
</script>

<template>
    <Container>
        <h2 class="text-lg font-medium text-gray-900">#203 The close button and useModal() of a local modal</h2>

        <ModalLink href="#local" data-testid="open-modal" class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
            Open modal
        </ModalLink>
    </Container>

    <Modal name="local">
        <h2 class="text-lg font-medium text-gray-900">Local modal</h2>

        <CloseFromChild />
    </Modal>
</template>
