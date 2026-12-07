<script setup>
import { Modal, ModalDescription, ModalTitle } from '@inertiaui/modal-vue'

const fields = ['First name', 'Last name', 'Email', 'Phone', 'Company', 'Job title', 'Street', 'City', 'Postal code', 'Country']
</script>

<template>
    <Modal scroll="inside">
        <template #header>
            <ModalTitle>Edit Profile</ModalTitle>
            <ModalDescription>Scroll the form: the header and footer stay in view.</ModalDescription>
        </template>

        <form id="profile-form" class="grid gap-4" @submit.prevent>
            <label v-for="field in fields" :key="field" class="grid gap-2">
                <span class="label">{{ field }}</span>
                <input type="text" class="input" />
            </label>
        </form>

        <template #footer="{ close }">
            <button type="button" class="btn-outline" @click="close">Cancel</button>
            <button type="submit" form="profile-form" class="btn-primary" @click="close">Save</button>
        </template>
    </Modal>
</template>
