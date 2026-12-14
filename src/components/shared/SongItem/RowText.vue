<template>
    <div class="row-text">
        <div class="main ellip">
            <component :is="to ? RouterLink : 'span'" :to="to" @click="to && $event.stopPropagation()">
                {{ title }}<span v-if="nickname" class="nickname">&nbsp;“{{ nickname }}”</span>
            </component>
            <span v-if="note" class="note">{{ note }}</span>
            <slot />
        </div>
        <div v-if="sub || $slots.sub" class="sub ellip">
            <slot name="sub">{{ sub }}</slot>
        </div>
    </div>
</template>

<script setup lang="ts">
import { RouteLocationRaw, RouterLink } from 'vue-router'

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

    a {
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
