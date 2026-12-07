<script setup>
import { ModalLink } from '@inertiaui/modal-vue'

import AppLayout from '../../components/AppLayout.vue'
</script>

<template>
    <AppLayout title="Activity" description="The log loads 15 events at a time as you scroll the modal.">
        <div>
            <ModalLink href="/activity/log" slideover class="btn-primary">View Activity Log</ModalLink>
        </div>
    </AppLayout>
</template>
