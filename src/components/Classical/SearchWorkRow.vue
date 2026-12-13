<template>
    <!-- a movement row plays the track -->
    <TrackRow
        v-if="track"
        class="search-movement-row"
        :track="track"
        :index="index"
        :image="track.image"
        :hide_index="index === undefined"
        @click="$emit('playThis')"
    >
        <RowText :title="track.classical!.title" :sub="track.classical!.sub" />
    </TrackRow>
    <!-- a work row opens the work on its recording -->
    <RouterLink v-else :to="link" class="search-work-row rounded-sm" :class="{ indexed }">
        <TrackIndex
            v-if="indexed"
            :index="index!"
            :is_fav="is_fav"
            :show-inline-fav-icon="settings.showInlineFavIcon"
            @click.stop
            @add-to-fav="toggleFav"
        />
        <div class="tile" :style="composerTint(work!.tint)">
            <span>{{ work!.mark }}</span>
        </div>
        <div class="text">
            <div class="title ellip">
                {{ work!.name }}<span v-if="work!.nickname || work!.subtitle" class="nickname"> “{{ work!.nickname || work!.subtitle }}”</span>
            </div>
            <div class="sub ellip">{{ [work!.catalogue, work!.composer].filter(Boolean).join(' · ') }}</div>
        </div>
        <div class="end">
            <div
                v-if="!indexed || settings.showInlineFavIcon"
                class="fav"
                :class="{ shown: is_fav && settings.highlightFavoriteTracks }"
                @click.stop.prevent="toggleFav"
            >
                <HeartSvg :state="is_fav" :no_emit="true" />
            </div>
            <div class="duration">{{ formatSeconds(work!.duration ?? 0) }}</div>
            <div class="menu-space"></div>
        </div>
    </RouterLink>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import { favType } from '@/enums'
import favoriteHandler from '@/helpers/favoriteHandler'
import { Track, WorkTile } from '@/interfaces'
import { Routes } from '@/router'
import { formatSeconds } from '@/utils'
import { isSmall } from '@/stores/content-width'
import useSettings from '@/stores/settings'
import composerTint from '@/utils/composerTint'

import HeartSvg from '@/components/shared/HeartSvg.vue'
import RowText from '@/components/shared/SongItem/RowText.vue'
import TrackIndex from '@/components/shared/SongItem/TrackIndex.vue'
import TrackRow from '@/components/shared/TrackRow.vue'

const props = defineProps<{
    // a work row opens the work on its recording
    work?: WorkTile
    // a movement row plays the track
    track?: Track
    // the row's number in a numbered list, as on the favorites page
    index?: number | string
}>()

defineEmits<{
    (e: 'playThis'): void
}>()

const settings = useSettings()
const indexed = computed(() => props.index !== undefined && !isSmall.value)

const is_fav = ref(false)
watch(
    () => props.work?.is_favorite,
    value => (is_fav.value = value ?? false),
    { immediate: true }
)

const link = computed(() => ({
    name: Routes.work,
    params: { token: props.work?.workhash },
    query: props.work?.albumhash ? { albumhash: props.work.albumhash } : {},
}))

/**
 * Favorite the work on this row's recording.
 */
function toggleFav() {
    const work = props.work
    if (!work) return
    favoriteHandler(
        is_fav.value,
        favType.work,
        work.workhash,
        () => (is_fav.value = true),
        () => (is_fav.value = false),
        work.albumhash ?? undefined
    )
}
</script>

<style lang="scss">
.search-work-row {
    display: grid;
    grid-template-columns: 3rem minmax(0, 1fr) max-content;
    align-items: center;
    gap: 1rem;
    height: 64px;
    padding-left: $small;
    color: inherit;
    cursor: pointer;
    user-select: none;

    &:hover {
        background-color: $gray5;

        .fav {
            @include fav-revealed;
        }
    }

    // a number column before the tile, as SongItem's
    &.indexed {
        grid-template-columns: 1.75rem 3rem minmax(0, 1fr) max-content;
        @include fav-index;
    }

    .tile {
        width: 3rem;
        height: 3rem;
        display: flex;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 0.3rem;
        border-radius: 0.4rem;
        background: var(--tile-bg);
        box-shadow: inset 0 0 0 0.5px color-mix(in srgb, var(--tile-label) 16%, transparent);
        color: var(--tile-label);
        font-family: Georgia, 'Times New Roman', serif;
        font-size: 0.7rem;
        line-height: 1;
        overflow: hidden;

        span {
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            line-height: 1.05;
        }

    }

    .text {
        min-width: 0;
    }

    .title {
        font-weight: 600;
        margin: 1px 0;

        // as the work header's names line
        .nickname {
            font-family: Georgia, 'Times New Roman', serif;
            font-style: italic;
            font-weight: 400;
        }
    }

    .sub {
        font-size: 0.85rem;
        color: $gray1;
    }

    // laid out like SongItem's TrackDuration, with an empty space for work rows where its menu button sits
    .end {
        display: flex;
        align-items: center;
        gap: 1rem;
        margin-right: $small;
    }

    .fav {
        width: 28px;
        height: 28px;
        margin-right: $small;
        user-select: none;
        @include fav-hidden;

        &.shown {
            visibility: visible;
            opacity: 1;
            transform: scale(0.8);
        }

        svg {
            color: $red;
        }

        > .heart-button {
            all: unset !important;
        }

        @include mediumPhones {
            display: none !important;
        }
    }

    .duration {
        font-size: 0.85rem;
        color: $gray1;
        font-variant-numeric: tabular-nums;

        @include mediumPhones {
            display: none;
        }
    }

    .menu-space {
        width: 2rem;
        flex-shrink: 0;
    }
}

.search-movement-row {
    cursor: pointer;

    .main {
        font-weight: 600;
    }
}
</style>
