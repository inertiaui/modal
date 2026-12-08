<script setup>
import { Link } from '@inertiajs/vue3'

import Container from '../Pages/Container.vue'

defineProps({ breadcrumbs: { type: Array, default: () => [] } })
</script>

<template>
    <Container>
        <Link href="/issues" class="text-sm text-indigo-600">All issues</Link>

        <h2 class="mt-2 text-lg font-medium text-gray-900">#305 Layout props a page sets with setLayoutProps()</h2>

        <p data-testid="breadcrumbs" class="mt-2 text-sm text-gray-500">{{ breadcrumbs.join(' / ') }}</p>

        <slot />
    </Container>
</template>
