<script setup>
import { Modal, ModalLink } from '@inertiaui/modal-vue'

import Container from './Container.vue'

const styles = ['cascade', 'dim', 'hide', 'blur']
</script>

<template>
    <Container>
        <h2 class="text-lg font-medium text-gray-900">Stack Styles</h2>

        <p class="mt-1 text-sm text-gray-500">Open a modal, then open another one from it to see how the one beneath looks.</p>

        <div class="mt-4 flex flex-wrap gap-2">
            <template v-for="style in styles" :key="style">
                <ModalLink
                    href="#team"
                    :stack="style"
                    :data-testid="`open-modal-${style}`"
                    class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                >
                    Modal ({{ style }})
                </ModalLink>

                <ModalLink
                    href="#team"
                    :stack="style"
                    slideover
                    :data-testid="`open-slideover-${style}`"
                    class="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                >
                    Slideover ({{ style }})
                </ModalLink>
            </template>
        </div>
    </Container>

    <Modal name="team" v-slot="{ config, close }">
        <h2 class="text-lg font-semibold">Edit team</h2>
        <p class="mt-1 text-sm text-gray-500">Change the name and members of Acme.</p>

        <label class="mt-4 block text-sm font-medium">Team name <input value="Acme" class="mt-1 block w-full rounded-md border px-3 py-1.5" /></label>

        <ul class="mt-4 divide-y text-sm">
            <li class="flex justify-between py-2">Jane Cooper <span class="text-gray-500">Owner</span></li>
            <li class="flex justify-between py-2">
                Wade Warren
                <ModalLink href="#remove" class="text-red-600">Remove Wade</ModalLink>
            </li>
        </ul>

        <div class="mt-4 flex justify-end gap-2">
            <ModalLink href="#invite" :stack="config.stack" :slideover="config.slideover" class="rounded-md border px-3 py-1.5 text-sm"
                >Invite member</ModalLink
            >
            <button type="button" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" @click="close">Save</button>
        </div>
    </Modal>

    <Modal name="invite" v-slot="{ config, close }">
        <h2 class="text-lg font-semibold">Invite member</h2>
        <p class="mt-1 text-sm text-gray-500">They get an email with a link to join Acme.</p>

        <label class="mt-4 block text-sm font-medium">Email <input value="esther@example.com" class="mt-1 block w-full rounded-md border px-3 py-1.5" /></label>

        <div class="mt-4 text-sm font-medium">Role</div>
        <div class="mt-1 flex gap-2">
            <input value="Member" aria-label="Role" class="block w-full rounded-md border px-3 py-1.5" />
            <ModalLink href="#role" :stack="config.stack" class="shrink-0 rounded-md border px-3 py-1.5 text-sm">Choose role</ModalLink>
        </div>

        <label class="mt-4 block text-sm font-medium"
            >Personal note <textarea rows="4" class="mt-1 block w-full rounded-md border px-3 py-1.5">Welcome to the team!</textarea>
        </label>

        <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="rounded-md border px-3 py-1.5 text-sm" @click="close">Cancel</button>
            <button type="button" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" @click="close">Send invite</button>
        </div>
    </Modal>

    <Modal name="role" v-slot="{ close }">
        <h2 class="text-lg font-semibold">Choose role</h2>
        <p class="mt-1 text-sm text-gray-500">A role decides what a member can change.</p>

        <div class="mt-4 space-y-2 text-sm">
            <label class="flex items-center gap-2"><input type="radio" name="role" /> Owner</label>
            <label class="flex items-center gap-2"><input type="radio" name="role" /> Admin</label>
            <label class="flex items-center gap-2"><input type="radio" name="role" checked /> Member</label>
        </div>

        <div class="mt-4 flex justify-end">
            <button type="button" class="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" @click="close">Select</button>
        </div>
    </Modal>

    <Modal name="remove" max-width="sm" v-slot="{ close }">
        <h2 class="text-lg font-semibold">Remove Wade Warren?</h2>
        <p class="mt-1 text-sm text-gray-500">He loses access to Acme right away.</p>

        <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="rounded-md border px-3 py-1.5 text-sm" @click="close">Cancel</button>
            <button type="button" class="rounded-md bg-red-600 px-3 py-1.5 text-sm text-white" @click="close">Remove</button>
        </div>
    </Modal>
</template>
