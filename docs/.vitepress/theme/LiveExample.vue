<script setup>
import { withBase } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

// Embeds the example app from docs/playground in a small browser window. The app runs the Vue package
// against a stand-in for the server, and keeps its history in memory, so the buttons here drive it.
const props = defineProps({
    path: { type: String, required: true },
    height: { type: Number, default: 440 },
    label: { type: String, default: 'Live example' },
})

const frame = ref(null)
const location = ref({ path: props.path, back: false, forward: false })
const src = computed(() => withBase(`/playground/?path=${encodeURIComponent(props.path)}`))

function send(command) {
    frame.value?.contentWindow?.postMessage({ playground: command }, window.location.origin)
}

function onMessage(event) {
    if (event.source === frame.value?.contentWindow && event.data?.playground === 'location') {
        location.value = event.data
    }
}

onMounted(() => window.addEventListener('message', onMessage))
onBeforeUnmount(() => window.removeEventListener('message', onMessage))
</script>

<template>
    <figure class="vp-raw live-example" :aria-label="label">
        <div class="live-example-bar">
            <button type="button" aria-label="Back" :disabled="!location.back" @click="send('back')">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
            </button>
            <button type="button" aria-label="Forward" :disabled="!location.forward" @click="send('forward')">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
            </button>
            <button type="button" aria-label="Reload" @click="send('reload')">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
                    <path d="M21 3v5h-5" />
                </svg>
            </button>
            <div class="live-example-url"><span class="live-example-host">example.test</span>{{ location.path }}</div>
            <span class="live-example-badge">Live</span>
        </div>
        <ClientOnly>
            <iframe ref="frame" :src="src" :title="label" loading="lazy" :style="{ height: `${height}px` }" />
        </ClientOnly>
    </figure>
</template>

<style scoped>
.live-example {
    margin: 1.5rem 0 2rem;
    overflow: hidden;
    border: 1px solid var(--vp-c-divider);
    border-radius: 0.875rem;
    background: var(--vp-c-bg);
    box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.live-example-bar {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid var(--vp-c-divider);
    background: var(--vp-c-bg-soft);
}

.live-example-bar button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.75rem;
    height: 1.75rem;
    border: 0;
    border-radius: 0.375rem;
    background: transparent;
    color: var(--vp-c-text-2);
}

.live-example-bar button:hover:not(:disabled) {
    background: var(--vp-c-default-soft);
    color: var(--vp-c-text-1);
}

.live-example-bar button:disabled {
    opacity: 0.35;
    cursor: default;
}

.live-example-bar svg {
    width: 1rem;
    height: 1rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
}

.live-example-url {
    flex: 1;
    min-width: 0;
    margin-left: 0.5rem;
    padding: 0.25rem 0.75rem;
    overflow: hidden;
    border-radius: 9999px;
    background: var(--vp-c-bg);
    color: var(--vp-c-text-1);
    font-family: var(--vp-font-family-mono);
    font-size: 0.8125rem;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.live-example-host {
    color: var(--vp-c-text-3);
}

.live-example-badge {
    margin-left: 0.5rem;
    padding: 0.125rem 0.5rem;
    border-radius: 9999px;
    background: var(--vp-c-brand-soft);
    color: var(--vp-c-brand-1);
    font-size: 0.75rem;
    font-weight: 600;
}

iframe {
    display: block;
    width: 100%;
    border: 0;
    color-scheme: normal;
}

/* An example directly above a code block shares its border, so the two read as one. */
:global(.vp-doc .live-example:has(+ div[class*='language-'])),
:global(.vp-doc .live-example:has(+ .vp-code-group)) {
    margin-bottom: 0;
    border-bottom-right-radius: 0;
    border-bottom-left-radius: 0;
}

:global(.vp-doc .live-example + div[class*='language-']),
:global(.vp-doc .live-example + .vp-code-group),
:global(.vp-doc .live-example + .vp-code-group .tabs) {
    margin-top: 0;
    border-top-right-radius: 0;
    border-top-left-radius: 0;
}
</style>
