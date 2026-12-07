<script setup>
import { ModalLink } from '@inertiaui/modal-vue'

import AppLayout from '../../components/AppLayout.vue'

const modals = ['top', 'center', 'bottom']
const slideovers = ['left', 'right', 'top', 'bottom']
</script>

<template>
    <AppLayout title="Positions" description="Open a modal or slideover at each position.">
        <div class="card grid gap-4 p-4">
            <div class="flex flex-wrap items-center gap-2">
                <span class="muted w-20 text-xs font-medium">Modal</span>
                <ModalLink
                    v-for="position in modals"
                    :key="position"
                    :href="`/positions/panel?label=${position}`"
                    :position="position"
                    class="btn-outline btn-sm"
                >
                    {{ position }}
                </ModalLink>
            </div>
            <div class="flex flex-wrap items-center gap-2">
                <span class="muted w-20 text-xs font-medium">Slideover</span>
                <ModalLink
                    v-for="position in slideovers"
                    :key="position"
                    :href="`/positions/panel?label=${position}`"
                    slideover
                    :position="position"
                    class="btn-outline btn-sm"
                >
                    {{ position }}
                </ModalLink>
            </div>
        </div>
    </AppLayout>
</template>
