<template>
    <div class="feedpanel">
        <h1 class="feed-title">{{ title }}</h1>

        <FeedRow
            v-if="feed.recentlyPlayed.length"
            :title="$t('FeedPanel.RecentlyPlayed')"
            type="track"
            :items="feed.recentlyPlayed"
            :route="{ name: Routes.playlist, params: { pid: 'recentlyplayed' } }"
        />
        <FeedRow
            v-if="feed.topArtists.length"
            :title="$t('FeedPanel.MostPlayedArtists')"
            type="artist"
            :items="feed.topArtists"
            :route="{ name: Routes.historyArtists }"
        />
        <FeedRow
            v-if="feed.topAlbums.length"
            :title="$t('FeedPanel.MostPlayedAlbums')"
            type="album"
            :items="feed.topAlbums"
            :route="{ name: Routes.historyAlbums }"
        />
        <FeedRow
            v-if="feed.recentlyAdded.length"
            :title="$t('FeedPanel.RecentlyAdded')"
            type="album"
            :items="feed.recentlyAdded"
        />
    </div>
</template>

<script setup lang="ts">
import { onMounted, watch } from 'vue'

import { Routes } from '@/router'
import useFeed from '@/stores/feedpanel'
import useTracker from '@/stores/tracker'

import FeedRow from './FeedRow.vue'

// FeedPanel of the Figma (node 12408:1935): the greeting and four blocks (recently played tracks, most played
// artists, most played albums, recently added). Only on the desktop, above 600px (HomeView decides).
defineProps<{ title: string }>()

const feed = useFeed()

onMounted(() => feed.fetchAll())

// a play was counted while the Home is open: the lists of the most played are asked again (before, they only
// changed when the page was opened again)
const tracker = useTracker()

watch(
    () => tracker.lastLogged,
    logged => {
        if (logged) feed.fetchAll()
    }
)
</script>

<style lang="scss">
.feedpanel {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: var(--feedpanel-block-gap);
    height: 100%;
    overflow-x: hidden;
    overflow-y: auto;
    // the thin scrollbar sits inside the right padding of the Figma, not next to it
    scrollbar-gutter: stable;
    // the grid of dots behind the blocks (identity of 2026-12-10); it scrolls with the content
    background: radial-gradient(circle at 1px 1px, var(--feedpanel-dot-color) 1.3px, transparent 1.6px) 0 0 / var(--feedpanel-dot-gap)
        var(--feedpanel-dot-gap);
    padding: var(--feedpanel-padding-top) calc(var(--feedpanel-padding-right) - var(--feedpanel-scrollbar-width))
        var(--feedpanel-padding-bottom) var(--feedpanel-padding-left);

    .feed-title {
        @include text('screen-title-48px');
        flex-shrink: 0;
        margin: 0;
        color: var(--feedpanel-title-color);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;

        // the phone (the Home uses this panel on every width): the greeting does not fit in 48px, so it is the section title
        // size and may use two lines (own decision)
        @include allPhones {
            @include text('section-title-28px');
            white-space: normal;
        }
    }

    .feed-row {
        flex-shrink: 0;
    }
}
</style>
