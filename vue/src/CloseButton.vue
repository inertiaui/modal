<script setup lang="ts">
import { getConfig } from '../../common'
import { cn } from '../../common/classes'

defineProps<{ partClass?: string | null }>()

const label = getConfig('closeLabel') as string
</script>

<template>
    <button
        type="button"
        :class="
            cn(
                'im-close-button text-iui-modal-close hover:text-iui-modal-close-hover focus-visible:ring-iui-modal-ring focus-visible:ring-offset-iui-modal-ring-offset absolute top-4 right-4 rounded-xs transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden',
                partClass,
            )
        "
    >
        <svg
            class="size-4"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
        >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
        </svg>
        <span class="sr-only">{{ label }}</span>
    </button>
</template>
