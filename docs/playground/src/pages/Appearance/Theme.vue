<script setup>
import { ModalLink } from '@inertiaui/modal-vue'
import { computed, onBeforeUnmount, ref, watchEffect } from 'vue'

import AppLayout from '../../components/AppLayout.vue'
import Segmented from '../../components/Segmented.vue'

const presets = {
    default: '/* The defaults match the Dialog of the Laravel starter kits */',
    rounded: `:root {
    --radius-iui-modal: 1.25rem;
    --spacing-iui-modal-padding: 2rem;
}`,
    sharp: `:root {
    --radius-iui-modal: 0;
    --shadow-iui-modal: none;
}`,
    violet: `:root {
    --color-iui-modal-surface: #f5f3ff;
    --color-iui-modal-border: #ddd6fe;
    --color-iui-modal-backdrop: rgb(46 16 101 / 0.6);
}

.dark {
    --color-iui-modal-surface: #1e1b4b;
    --color-iui-modal-border: #3730a3;
}`,
}

const preset = ref('default')
const css = computed(() => presets[preset.value])

// Apply the preset as the app's own CSS would
const style = document.createElement('style')
document.head.append(style)
watchEffect(() => (style.textContent = css.value))
onBeforeUnmount(() => style.remove())
</script>

<template>
    <AppLayout title="Theme Tokens" description="Pick a preset and open the modal.">
        <template #actions>
            <ModalLink href="/theme/panel" class="btn-primary">Open Modal</ModalLink>
        </template>

        <div class="card grid gap-3 p-4">
            <Segmented v-model="preset" label="Preset" :options="Object.keys(presets)" />
            <pre class="muted overflow-x-auto rounded-md bg-neutral-100 p-3 font-mono text-xs dark:bg-neutral-900">{{ css }}</pre>
        </div>
    </AppLayout>
</template>
