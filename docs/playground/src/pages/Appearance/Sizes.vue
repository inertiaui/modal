<script setup>
import { ModalLink } from '@inertiaui/modal-vue'
import { onBeforeUnmount, ref, watch } from 'vue'

import AppLayout from '../../components/AppLayout.vue'

const sizes = ['sm', 'md', 'lg', 'xl', '2xl']
const redefine = ref(false)

// The widths are theme variables, so redefining one changes every modal that uses it
watch(redefine, (on) => document.documentElement.style.setProperty('--container-iui-modal-xl', on ? '40rem' : null))
onBeforeUnmount(() => document.documentElement.style.removeProperty('--container-iui-modal-xl'))
</script>

<template>
    <AppLayout title="Widths" description="Open a modal at each width.">
        <div class="card grid gap-4 p-4">
            <div class="flex flex-wrap gap-2">
                <ModalLink v-for="size in sizes" :key="size" :href="`/sizes/panel?size=${size}`" :max-width="size" class="btn-outline btn-sm">
                    {{ size }}
                </ModalLink>
            </div>
            <label class="flex items-center gap-2">
                <input v-model="redefine" type="checkbox" class="size-4 accent-neutral-900 dark:accent-neutral-50" />
                <span>Redefine <code class="font-mono text-xs">xl</code> as 40rem</span>
            </label>
            <pre class="muted overflow-x-auto rounded-md bg-neutral-100 p-3 font-mono text-xs dark:bg-neutral-900">{{
                redefine ? ':root {\n    --container-iui-modal-xl: 40rem;\n}' : '/* xl is 36rem by default */'
            }}</pre>
        </div>
    </AppLayout>
</template>
