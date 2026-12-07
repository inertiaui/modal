<script setup>
import { ModalLink } from '@inertiaui/modal-vue'

import AppLayout from '../../components/AppLayout.vue'
</script>

<template>
    <AppLayout title="Invoices" description="The invoice opens at once, and its lines load in a second request.">
        <div class="card divide-y divide-neutral-200 dark:divide-neutral-800">
            <div v-for="id in [1042, 1041]" :key="id" class="flex items-center gap-3 px-4 py-2.5">
                <div class="flex-1 font-medium">INV-{{ id }}</div>
                <ModalLink :href="`/invoices/${id}`" class="btn-outline btn-sm">View</ModalLink>
            </div>
        </div>
    </AppLayout>
</template>
