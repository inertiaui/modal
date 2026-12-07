<script setup>
import { Modal, ModalLink } from '@inertiaui/modal-vue'

import AppLayout from '../../components/AppLayout.vue'
</script>

<template>
    <AppLayout title="Report" description="The modal lives in this page, so it opens without a request.">
        <div>
            <ModalLink href="#share-report" class="btn-primary">Share Report</ModalLink>
        </div>

        <Modal name="share-report" max-width="md" title="Share Report" description="Anyone with the link can view this report.">
            <input type="text" class="input font-mono text-xs" readonly value="https://example.test/reports/q4" aria-label="Link" />

            <template #footer="{ close }">
                <button type="button" class="btn-primary" @click="close">Done</button>
            </template>
        </Modal>
    </AppLayout>
</template>
