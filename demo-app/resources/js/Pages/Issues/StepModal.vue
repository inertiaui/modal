<script setup>
import { Modal, ModalLink } from '@inertiaui/modal-vue'

defineProps({
    name: String,
    random: String,
    token: String,
    next: String,
    nextOptions: Object,
    navigate: Boolean,
})
</script>

<template>
    <Modal #default="{ reload }">
        <h2 class="text-lg font-medium text-gray-900">Modal {{ name }}</h2>

        <p v-if="random">
            Random: <span :data-testid="`random-${name}`">{{ random }}</span>
        </p>

        <p v-if="token">
            Once token: <span :data-testid="`token-${name}`">{{ token }}</span>
        </p>

        <div class="mt-4 flex gap-2">
            <button v-if="random" type="button" :data-testid="`reload-${name}`" @click="reload()">Reload {{ name }}</button>

            <ModalLink v-if="next" v-bind="nextOptions?.config" :href="next" :navigate="navigate" :data-testid="`next-${name}`"> Next </ModalLink>
        </div>
    </Modal>
</template>
