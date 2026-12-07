<script setup>
import { InfiniteScroll, Modal } from '@inertiaui/modal-vue'

defineProps({
    users: Object,
})
</script>

<template>
    <Modal>
        <h2 class="text-lg font-medium text-gray-900">Users</h2>

        <InfiniteScroll data="users">
            <div v-for="user in users.data" :key="user.id" data-testid="scroll-user" class="h-40 border-b py-2">
                {{ user.name }}
            </div>
        </InfiniteScroll>
    </Modal>
</template>
