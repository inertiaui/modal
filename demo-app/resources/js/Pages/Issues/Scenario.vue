<script setup>
import { Link, router } from '@inertiajs/vue3'
import { ModalLink } from '@inertiaui/modal-vue'
import { ref } from 'vue'

import Container from '../Container.vue'

defineProps({
    issue: Number,
    title: String,
    links: Array,
    count: String,
    stamp: String,
    post: String,
})

const clicks = ref(0)
</script>

<template>
    <Container>
        <Link href="/issues" class="text-sm text-indigo-600">All issues</Link>

        <h2 class="mt-2 text-lg font-medium text-gray-900">#{{ issue }} {{ title }}</h2>

        <div class="mt-4 flex gap-2">
            <ModalLink
                v-for="link in links"
                :key="link.href"
                v-bind="link.attrs"
                :href="link.href"
                :data-testid="link.testid"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
            >
                {{ link.label }}
            </ModalLink>

            <button type="button" data-testid="page-button" class="rounded-md bg-gray-200 px-2 py-1 text-xs" @click="clicks++">
                Page button clicked {{ clicks }} times
            </button>

            <button v-if="post" type="button" data-testid="page-post" class="rounded-md bg-gray-200 px-2 py-1 text-xs" @click="router.post(post)">
                Submit page form
            </button>
        </div>

        <p v-if="count" data-testid="count" class="mt-4 text-sm">{{ count }}</p>

        <p v-if="stamp" data-testid="stamp" class="mt-1 text-sm">{{ stamp }}</p>

        <div id="scenario-portal" data-testid="scenario-portal" class="mt-4"></div>
    </Container>
</template>
