<script setup>
import { Modal, ModalDescription, ModalLink, ModalTitle } from '@inertiaui/modal-vue'
import { ref } from 'vue'

import Container from './Container.vue'

const fields = [
    'First name',
    'Last name',
    'Email',
    'Phone',
    'Company',
    'Job title',
    'Street',
    'City',
    'Postal code',
    'Country',
    'Website',
    'GitHub',
    'LinkedIn',
    'Mastodon',
    'Time zone',
    'Language',
]

const saved = ref(false)

function save(close) {
    saved.value = true
    close()
}
</script>

<template>
    <Container>
        <h2 class="text-lg font-medium text-gray-900">Modal Layout</h2>

        <p class="mt-1 text-sm text-gray-500">Modals with a title and description, and a header and footer that stay in view while the body scrolls.</p>

        <div class="mt-4 flex flex-wrap gap-2">
            <ModalLink href="#profile" data-testid="open-profile" class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
                Long form
            </ModalLink>

            <ModalLink
                href="#profile"
                scroll="outside"
                data-testid="open-profile-outside"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
            >
                Long form (outside scroll)
            </ModalLink>

            <ModalLink
                href="#profile"
                slideover
                data-testid="open-profile-slideover"
                class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
            >
                Long form in a slideover
            </ModalLink>

            <ModalLink href="#team" data-testid="open-team" class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
                Title and description
            </ModalLink>

            <ModalLink href="#delete" data-testid="open-delete" class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
                Alert dialog
            </ModalLink>

            <ModalLink href="#plain" data-testid="open-plain" class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
                Plain modal
            </ModalLink>
        </div>

        <p v-if="saved" data-testid="saved" class="mt-4 text-sm text-green-600">Your profile has been saved.</p>
    </Container>

    <Modal name="profile" scroll="inside">
        <template #header>
            <ModalTitle>Edit profile</ModalTitle>
            <ModalDescription>Change your contact details and the links on your profile.</ModalDescription>
        </template>

        <template #default="{ close }">
            <form id="profile-form" class="space-y-4" @submit.prevent="save(close)">
                <label v-for="field in fields" :key="field" class="block text-sm font-medium">
                    {{ field }}
                    <input :name="field" class="mt-1 block w-full rounded-md border px-3 py-1.5" />
                </label>
            </form>
        </template>

        <template #footer="{ close }">
            <button type="button" class="rounded-md border px-3 py-1.5 text-sm" @click="close">Cancel</button>
            <button type="submit" form="profile-form" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white">Save</button>
        </template>
    </Modal>

    <Modal name="team" title="Acme" description="Jane Cooper owns this team, and Wade Warren is a member.">
        <p class="text-sm">Members can edit their own profile from here.</p>

        <ModalLink href="#profile" class="mt-4 inline-block rounded-md border px-3 py-1.5 text-sm">Edit profile</ModalLink>
    </Modal>

    <Modal
        name="delete"
        role="alertdialog"
        title="Delete your account?"
        description="All of your data is removed right away. You can't undo this."
        max-width="md"
    >
        <template #footer="{ close }">
            <button type="button" class="rounded-md border px-3 py-1.5 text-sm" @click="close">Cancel</button>
            <button type="button" class="rounded-md bg-red-600 px-3 py-1.5 text-sm text-white" @click="close">Delete account</button>
        </template>
    </Modal>

    <Modal name="plain" v-slot="{ close }">
        <h2 class="text-lg font-semibold">Plain modal</h2>
        <p class="mt-1 text-sm text-gray-500">This modal uses none of the layout options.</p>

        <div class="mt-4 flex justify-end">
            <button type="button" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" @click="close">Done</button>
        </div>
    </Modal>
</template>
