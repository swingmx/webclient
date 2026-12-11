<template>
    <div class="work-list">
        <div class="heading">
            <RouterLink
                v-if="moreLink || moreTo"
                :to="moreTo ?? { name: Routes.artistWorks, params: { hash: artisthash }, query: filterQuery(filter) }"
                class="title"
            >
                {{ title }}
                <span class="arrow">›</span>
            </RouterLink>
            <div v-else class="title">{{ title }}</div>
            <div v-if="filters.length" class="filters">
                <RouterLink :to="{ query: filterQuery(null) }" replace class="filter" :class="{ active: !filter }">
                    {{ $t('Views.ComposerView.All') }}
                </RouterLink>
                <RouterLink
                    v-for="item in filters"
                    :key="item.slug"
                    :to="{ query: filterQuery(item.slug) }"
                    replace
                    class="filter"
                    :class="{ active: filter === item.slug }"
                >
                    {{ item.name }}
                </RouterLink>
            </div>
        </div>
        <div
            ref="rowsEl"
            class="rows"
            :class="{ split: (columns ?? 1) > 1, compact }"
            :style="(columns ?? 1) > 1 ? { gridTemplateRows: `repeat(${Math.ceil(works.length / (columns ?? 1))}, auto)` } : {}"
        >
        <RouterLink
            v-for="work in shown"
            :key="work.workhash"
            :to="{ name: Routes.work, params: { token: work.workhash }, query: { albumhash: work.albumhash } }"
            class="row rounded-sm"
            :class="{ 'no-year': showComposer, 'no-duration': hideDuration }"
        >
            <div class="main">
                <div v-if="work.mark" class="tile" :style="workTint(work.workhash)">
                    <span>{{ work.mark }}</span>
                </div>
                <div class="text">
                    <div v-if="showComposer && work.composer" class="composer ellip">{{ work.composer }}</div>
                    <div class="name ellip">
                        {{ work.name }}
                        <span v-if="work.nickname || work.subtitle" class="nickname">“{{ work.nickname || work.subtitle }}”</span>
                    </div>
                    <div class="meta ellip">{{ meta(work) }}</div>
                </div>
            </div>
            <template v-if="!compact">
                <div v-if="!hideDuration" class="duration">{{ work.duration ? formatSeconds(work.duration) : '' }}</div>
                <div class="recordings">{{ rightLabel(work) }}</div>
                <div v-if="!showComposer" class="year">{{ work.year_composed ?? '' }}</div>
            </template>
        </RouterLink>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import { useT } from '@/i18n'
import { PersonFilter, WorkRow } from '@/interfaces'
import { Routes } from '@/router'
import { RouteLocationRaw } from 'vue-router'
import formatSeconds from '@/utils/useFormatSeconds'
import { workTint } from '@/utils/composerTint'

const props = defineProps<{
    artisthash: string
    title: string
    works: WorkRow[]
    filters: PersonFilter[]
    filterKey: string
    filter: string | null
    moreLink?: boolean
    // performer pages label each work with its composer
    showComposer?: boolean
    // where the title links when it is not the artist works page
    moreTo?: RouteLocationRaw
    // rows laid out in this many columns, filled top to bottom
    columns?: number
    // small cards in a grid, without the date and duration
    compact?: boolean
    // leave the duration out where rows are short of room, as on the classical home
    hideDuration?: boolean
    // compact grid rows to show; works past them are left out
    maxRows?: number
}>()

const { t } = useT()

// match the compact grid's minimum card width and gap in pixels
const CARD_MIN = 288
const CARD_GAP = 16

const rowsEl = ref<HTMLElement | null>(null)
const width = ref(0)
let observer: ResizeObserver | null = null

const shown = computed(() => {
    if (!props.maxRows) return props.works
    const columns = Math.max(1, Math.floor((width.value + CARD_GAP) / (CARD_MIN + CARD_GAP)))
    return props.works.slice(0, columns * props.maxRows)
})

onMounted(() => {
    if (!rowsEl.value) return
    observer = new ResizeObserver(([entry]) => (width.value = entry.contentRect.width))
    observer.observe(rowsEl.value)
})

onBeforeUnmount(() => observer?.disconnect())

/**
 * The column before the duration: the date added, the recording count, or
 * the recording year, whichever the row carries.
 */
function rightLabel(work: WorkRow) {
    if (work.added) {
        return new Date(work.added * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    }
    if (work.recording_count !== undefined) {
        return t('Views.ComposerView.Recordings', { n: work.recording_count }, work.recording_count)
    }
    return work.year ?? ''
}

function filterQuery(slug: string | null) {
    return slug ? { [props.filterKey]: slug } : {}
}

/**
 * The row's catalogue ids and form, then who else is on the recording.
 */
function meta(work: WorkRow) {
    const others = work.with?.length ? t('Views.ComposerView.With', { names: work.with.join(', ') }) : ''
    return [work.meta, others].filter(Boolean).join(' · ')
}
</script>

<style lang="scss">
.work-list {
    padding: 1rem 0.75rem 1rem 0.75rem;

    .heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        margin-bottom: 1rem;
    }

    .title {
        font-size: 1.15rem;
        font-weight: 700;
        color: inherit;

        .arrow {
            color: $gray1;
            margin-left: $smaller;
        }
    }

    .rows.split {
        display: grid;
        grid-auto-flow: column;
        grid-auto-columns: minmax(0, 1fr);
        column-gap: 2rem;
    }

    .rows.compact {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr));
        gap: 1rem;

        .row {
            grid-template-columns: minmax(0, 1fr);
            background-color: #121212;
            margin: 0;

            &:hover {
                background-color: $gray4;
            }
        }
    }

    .filters {
        display: flex;
        flex-wrap: wrap;
        gap: $small;
    }

    .filter {
        padding: $smaller 0.75rem;
        border: solid 1px $gray3;
        border-radius: 2rem;
        font-size: 0.85rem;
        color: inherit;

        &.active {
            background-color: $white;
            border-color: $white;
            color: $black;
        }
    }

    .row {
        display: grid;
        grid-template-columns: 1fr 4rem 6rem 3.75rem;
        align-items: center;
        gap: 1rem;
        padding: $small $small;
        color: inherit;

        // the row's text stays in line with the heading above it
        margin: 0 (-$small);

        &:hover {
            background-color: $gray5;
        }

        &.no-year {
            grid-template-columns: 1fr 4rem 6rem;
        }

        &.no-duration {
            grid-template-columns: 1fr 6rem 3.75rem;

            &.no-year {
                grid-template-columns: 1fr 6rem;
            }
        }
    }

    .composer {
        font-size: 12px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        margin-bottom: 3px;
    }

    .year,
    .recordings,
    .meta,
    .composer {
        font-size: 0.85rem;
        color: $gray1;
    }

    .main {
        display: flex;
        align-items: center;
        gap: 1rem;
        min-width: 0;
    }

    .text {
        min-width: 0;
    }


    // as the search work row's tile
    .tile {
        flex-shrink: 0;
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
        overflow: hidden;

        span {
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            line-height: 1.05;
        }
    }

    .name {
        font-weight: 600;

        .nickname {
            font-family: Georgia, 'Times New Roman', serif;
            font-style: italic;
            font-weight: 400;
        }
    }

    // rows that name the composer have three lines of text; the tile is as tall as they are
    .row.no-year .tile {
        width: 3.625rem;
        height: 3.625rem;
        font-size: 0.8rem;
    }

    .meta {
        margin-top: $smaller;
    }

    .recordings {
        text-align: center;
    }

    .year {
        text-align: right;
        font-variant-numeric: tabular-nums;
    }

    .duration {
        font-variant-numeric: tabular-nums;
        font-size: 0.85rem;
    }

    @include for-desktop-down {
        .rows.split {
            display: block;
        }
    }

    @include largePhones {
        .heading {
            flex-direction: column;
            align-items: flex-start;
        }

        .row,
        .row.no-duration,
        .row.no-duration.no-year {
            grid-template-columns: 1fr max-content;
        }

        .year,
        .recordings {
            display: none;
        }
    }
}
</style>
