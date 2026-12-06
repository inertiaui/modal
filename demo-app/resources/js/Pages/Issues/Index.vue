<script setup>
import { Link } from '@inertiajs/vue3'

import Container from '../Container.vue'

defineProps({
    scenarios: Array,
})
</script>

<template>
    <Container>
        <h2 class="text-lg font-medium text-gray-900">Reported issues</h2>

        <ul class="mt-4 space-y-2">
            <li v-for="scenario in scenarios" :key="scenario.issue">
                <Link :href="scenario.href" class="text-indigo-600"> #{{ scenario.issue }} {{ scenario.title }} </Link>
            </li>
        </ul>
    </Container>
</template>
