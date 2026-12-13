<template>
    <div class="row-text">
        <div class="main ellip">
            <RouterLink v-if="to" :to="to" @click.stop>{{ title }}</RouterLink>
            <template v-else>{{ title }}</template>
            <span v-if="nickname" class="nickname">“{{ nickname }}”</span>
            <span v-if="note" class="note">{{ note }}</span>
            <slot />
        </div>
        <div v-if="sub" class="sub ellip">{{ sub }}</div>
    </div>
</template>

<script setup lang="ts">
import { RouteLocationRaw } from 'vue-router'

// A classical row's text for TrackRow: a main line, and a smaller one under it when there is one.
defineProps<{
    title: string
    // a work's nickname, in quotes after the title
    nickname?: string | null
    // gray text after the title, such as a movement's arrangement
    note?: string | null
    sub?: string | null
    // where the title links
    to?: RouteLocationRaw
}>()
</script>

<style lang="scss">
.row-text {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;

    .main a {
        color: inherit;

        &:hover {
            text-decoration: underline;
        }
    }

    .nickname,
    .note {
        font-family: Georgia, 'Times New Roman', serif;
        font-style: italic;
        font-weight: 400;
        margin-left: $smaller;
    }

    .note {
        font-size: 0.9em;
        color: $gray1;
        margin-left: 0.5rem;
    }

    .sub {
        font-size: 0.85rem;
        font-weight: 400;
        color: $gray1;
    }
}
</style>
