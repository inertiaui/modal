<script setup>
import { setLayoutProps } from '@inertiajs/vue3'
import { ModalLink } from '@inertiaui/modal-vue'

import BreadcrumbLayout from '../../Components/BreadcrumbLayout.vue'

defineOptions({ layout: BreadcrumbLayout })

const props = defineProps({ team: String })

setLayoutProps({ breadcrumbs: ['Teams', props.team] })
</script>

<template>
    <ModalLink
        href="/issues/305/modal"
        data-testid="open-modal"
        class="mt-4 inline-block rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
    >
        Open modal
    </ModalLink>
</template>
