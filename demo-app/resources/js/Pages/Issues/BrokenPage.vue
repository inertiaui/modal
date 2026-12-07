<script setup>
window.brokenPageRenders = (window.brokenPageRenders ?? 0) + 1

throw new Error('This page fails to render.')
</script>

<template>
    <p>This page fails to render.</p>
</template>
