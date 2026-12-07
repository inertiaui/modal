<script setup>
import { ModalLink } from '@inertiaui/modal-vue'

import AppLayout from '../../components/AppLayout.vue'
</script>

<template>
    <AppLayout title="Products" description="The server takes a second to respond. Compare the three links.">
        <div class="grid gap-3 sm:grid-cols-3">
            <div class="card grid gap-3 p-4">
                <div>
                    <div class="font-medium">Desk Lamp</div>
                    <div class="muted text-xs">Opens once the server responds</div>
                </div>
                <ModalLink href="/products/1" class="btn-outline btn-sm">Open</ModalLink>
            </div>
            <div class="card grid gap-3 p-4">
                <div>
                    <div class="font-medium">Notebook</div>
                    <div class="muted text-xs">Hover first: it prefetches</div>
                </div>
                <ModalLink href="/products/2" prefetch class="btn-outline btn-sm">Open with Prefetch</ModalLink>
            </div>
            <div class="card grid gap-3 p-4">
                <div>
                    <div class="font-medium">Backpack</div>
                    <div class="muted text-xs">Opens at once, then loads</div>
                </div>
                <ModalLink href="/products/3" instant max-width="md" class="btn-outline btn-sm">Open Instantly</ModalLink>
            </div>
        </div>
    </AppLayout>
</template>
