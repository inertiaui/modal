<script setup>
import { ModalLink } from '@inertiaui/modal-vue'

import AppLayout from '../../components/AppLayout.vue'
</script>

<template>
    <AppLayout title="Profile" description="A long form keeps its header and buttons in view, and only its body scrolls.">
        <div class="flex flex-wrap gap-2">
            <ModalLink href="/profile/edit" class="btn-primary">Edit in Modal</ModalLink>
            <ModalLink href="/profile/edit" slideover class="btn-outline">Edit in Slideover</ModalLink>
        </div>
    </AppLayout>
</template>
