<script setup>
import { useData, useRoute, withBase } from 'vitepress'
import { computed } from 'vue'

const route = useRoute()
const { site } = useData()

// Strip the base path to get the clean route (e.g. /v2/modal-props)
const cleanPath = computed(() => {
    const base = site.value.base || '/'
    if (base !== '/' && route.path.startsWith(base)) {
        return route.path.slice(base.length - 1) // keep leading /
    }
    return route.path
})

const isV0 = computed(() => cleanPath.value.startsWith('/v0/') || cleanPath.value === '/v0')
const isV2 = computed(() => cleanPath.value.startsWith('/v2/') || cleanPath.value === '/v2')
const isV3 = computed(() => cleanPath.value.startsWith('/v3/') || cleanPath.value === '/v3')

const version = computed(() => (isV0.value ? 'v0' : isV2.value ? 'v2' : 'v3'))

// Every page of the older versions exists in the current version, which lives at the root.
const currentPath = computed(() => withBase(cleanPath.value.replace(/^\/v[0-9]+/, '') || '/introduction'))
</script>

<template>
    <div v-if="isV0 || isV2 || isV3" class="version-banner">
        <strong>{{ version }} (Unsupported)</strong> &mdash; This version no longer receives bug fixes or security fixes. Inertia Modal 4.x is the only
        supported version.
        <a :href="currentPath">Switch to the v4 docs &rarr;</a>
    </div>
</template>

<style scoped>
.version-banner {
    padding: 10px 16px;
    border-radius: 8px;
    margin-bottom: 20px;
    font-size: 14px;
    background-color: var(--vp-custom-block-warning-bg);
    border: 1px solid var(--vp-custom-block-warning-border);
    color: var(--vp-custom-block-warning-text);
}

.version-banner a {
    font-weight: 600;
    text-decoration: underline;
}
</style>
