<script setup>
import { ModalLink } from '@inertiaui/modal-vue'
import { ref } from 'vue'

import AppLayout from '../../components/AppLayout.vue'
import Segmented from '../../components/Segmented.vue'

const stack = ref('cascade')
const type = ref('modal')
</script>

<template>
    <AppLayout title="Stacked Modals" description="Pick a style, open a modal, and open another one on top of it.">
        <div class="card grid gap-3 p-4">
            <Segmented v-model="stack" label="Stack" :options="['cascade', 'dim', 'hide', 'blur']" />
            <Segmented v-model="type" label="Type" :options="['modal', 'slideover']" />
        </div>

        <div>
            <ModalLink :href="`/stack/1?stack=${stack}&type=${type}`" :stack="stack" :slideover="type === 'slideover'" class="btn-primary">
                Open {{ type === 'slideover' ? 'Slideover' : 'Modal' }}
            </ModalLink>
        </div>
    </AppLayout>
</template>
