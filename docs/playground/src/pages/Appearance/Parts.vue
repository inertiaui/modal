<script setup>
import { ModalLink } from '@inertiaui/modal-vue'
import { computed, ref } from 'vue'

import AppLayout from '../../components/AppLayout.vue'
import Segmented from '../../components/Segmented.vue'

const presets = {
    default: {},
    roomy: {
        panel: 'rounded-2xl p-8',
        title: 'text-2xl',
        footer: 'pt-4',
    },
    accent: {
        panel: 'rounded-none border-0 border-t-4 border-violet-500',
        title: 'text-violet-700 dark:text-violet-300',
        closeButton: 'text-violet-500 hover:text-violet-700',
    },
    compact: {
        panel: 'p-4',
        header: 'gap-1',
        title: 'text-base',
        description: 'text-xs',
    },
}

const preset = ref('roomy')
const partClasses = computed(() => presets[preset.value])
const code = computed(() =>
    Object.keys(partClasses.value).length === 0
        ? '{}'
        : `{\n${Object.entries(partClasses.value)
              .map(([part, classes]) => `    ${part}: '${classes}',`)
              .join('\n')}\n}`,
)
</script>

<template>
    <AppLayout title="Part Classes" description="Pick a preset and open the modal.">
        <template #actions>
            <ModalLink href="/parts/panel" :part-classes="partClasses" class="btn-primary">Open Modal</ModalLink>
        </template>

        <div class="card grid gap-3 p-4">
            <Segmented v-model="preset" label="Preset" :options="Object.keys(presets)" />
            <pre class="muted overflow-x-auto rounded-md bg-neutral-100 p-3 font-mono text-xs dark:bg-neutral-900">{{ code }}</pre>
        </div>
    </AppLayout>
</template>
