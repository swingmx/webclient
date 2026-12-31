<template>
    <div class="content-page collections-list">
        <GenericHeader>
            <template #name>{{ $t('CollectionList.Title') }}</template>
            <template #description>
                {{ loaded ? $t('CollectionList.Count', { n: collections.length }, collections.length) : '\u00a0' }}
            </template>
            <template #right>
                <button class="new" @click="modal.showCollectionModal()">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                    {{ $t('Menus.Utils.NewCollection') }}
                </button>
            </template>
        </GenericHeader>

        <div class="toolbar">
            <input
                v-model="query"
                class="search rounded-sm no-border"
                type="search"
                spellcheck="false"
                :placeholder="$t('CollectionList.Search')"
                :aria-label="$t('CollectionList.Search')"
            />
            <div class="controls">
                <DropDown
                    :items="sorts"
                    :current="sorts.find(option => option.key === sort) || sorts[0]"
                    component_key="collsort"
                    reverse="hide"
                    @item-clicked="sort = $event.key"
                />
                <span class="divider"></span>
                <button
                    class="viewbtn"
                    :class="{ active: view === 'grid' }"
                    :title="$t('CollectionList.Grid')"
                    :aria-label="$t('CollectionList.Grid')"
                    :aria-pressed="view === 'grid'"
                    @click="view = 'grid'"
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <rect x="4" y="4" width="7" height="7" rx="1.5" />
                        <rect x="13" y="4" width="7" height="7" rx="1.5" />
                        <rect x="4" y="13" width="7" height="7" rx="1.5" />
                        <rect x="13" y="13" width="7" height="7" rx="1.5" />
                    </svg>
                </button>
                <button
                    class="viewbtn"
                    :class="{ active: view === 'list' }"
                    :title="$t('CollectionList.List')"
                    :aria-label="$t('CollectionList.List')"
                    :aria-pressed="view === 'list'"
                    @click="view = 'list'"
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
                    </svg>
                </button>
            </div>
        </div>

        <div v-if="shown.length && view === 'grid'" class="grid">
            <CollectionCard v-for="c in shown" :key="c.id" :collection="card(c)" />
        </div>

        <div v-else-if="shown.length" class="rows">
            <RouterLink
                v-for="c in shown"
                :key="c.id"
                class="row item"
                :to="{ name: Routes.collection, params: { collection: c.id } }"
            >
                <img
                    v-if="c.extra.image"
                    class="cover"
                    :src="paths.images.collection + c.extra.image"
                    :style="blurhashStyle(c.extra.blurhash)"
                    alt=""
                />
                <div v-else class="cover"></div>
                <div class="text">
                    <span class="name ellip">{{ c.name }}</span>
                    <span class="desc ellip">{{ c.extra.description || '—' }}</span>
                </div>
                <div class="actions">
                    <button
                        :title="$t('CollectionView.Edit')"
                        :aria-label="$t('CollectionView.Edit')"
                        @click.prevent.stop="modal.showCollectionModal({ collection: c })"
                    >
                        <PencilSvg class="pencil" />
                    </button>
                    <button
                        class="delete"
                        :title="$t('Common.Delete')"
                        :aria-label="$t('Common.Delete')"
                        @click.prevent.stop="modal.showCollectionModal({ collection: c, delete: true })"
                    >
                        <DeleteSvg />
                    </button>
                </div>
                <span class="info">{{ sort === 'size' ? counts(c) : updated(c) }}</span>
            </RouterLink>
        </div>

        <div v-else-if="loaded" class="none">
            <b>{{ query.trim() ? $t('CollectionList.NoMatch', { query: query.trim() }) : $t('CollectionList.Empty') }}</b>
            <span v-if="query.trim()">{{ $t('CollectionList.NoMatchText') }}</span>
        </div>
    </div>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, onMounted, ref, watch } from 'vue'

import { paths } from '@/config'
import { useT } from '@/i18n'
import { CollectionCard as Card, CollectionRef } from '@/interfaces'
import { getAllCollections } from '@/requests/collections'
import { Routes } from '@/router'
import useModal from '@/stores/modal'
import useSettings from '@/stores/settings'
import blurhashStyle from '@/utils/blurhashStyle'
import { timeAgo } from '@/utils/timeago'
import updatePageTitle from '@/utils/updatePageTitle'

import DeleteSvg from '@/assets/icons/delete.svg'
import PencilSvg from '@/assets/icons/pencil.svg'
import CollectionCard from '@/components/Collections/CollectionCard.vue'
import DropDown from '@/components/shared/DropDown.vue'
import GenericHeader from '@/components/shared/GenericHeader.vue'

const { t } = useT()
const modal = useModal()

const collections = ref<CollectionRef[]>([])
const loaded = ref(false)
const query = ref('')
const { collections_sort: sort, collections_view: view } = storeToRefs(useSettings())

const sorts = [
    { key: 'recent', title: t('CollectionList.SortRecent') },
    { key: 'size', title: t('CollectionList.SortSize') },
    { key: 'az', title: t('CollectionList.SortAZ') },
]

const size = (c: CollectionRef) => c.album_count + c.artist_count

const shown = computed(() => {
    const q = query.value.trim().toLowerCase()
    // the server sends them most recently updated first
    const list = collections.value.filter(
        c => !q || c.name.toLowerCase().includes(q) || (c.extra.description || '').toLowerCase().includes(q)
    )

    if (sort.value === 'az') list.sort((a, b) => a.name.localeCompare(b.name))
    if (sort.value === 'size') list.sort((a, b) => size(b) - size(a))
    return list
})

function card(c: CollectionRef): Card {
    const { image, blurhash } = c.extra
    return { id: c.id, name: c.name, image, blurhash, album_count: c.album_count, artist_count: c.artist_count }
}

function counts(c: CollectionRef) {
    const parts = [
        [c.album_count, 'Common.Album'],
        [c.artist_count, 'Common.Artist'],
    ] as const
    return (
        parts
            .filter(([n]) => n)
            .map(([n, key]) => `${n.toLocaleString()} ${t(key, n)}`)
            .join(' · ') || '—'
    )
}

function updated(c: CollectionRef) {
    return c.extra.last_updated ? t('CollectionList.LastUpdated', { time: timeAgo(c.extra.last_updated) }) : '—'
}

async function load() {
    collections.value = await getAllCollections()
    loaded.value = true
}

// the dialog creates, edits and deletes collections
watch(
    () => modal.visible,
    visible => visible || load()
)

onMounted(() => {
    updatePageTitle(t('CollectionList.Title'))
    load()
})
</script>

<style lang="scss">
.collections-list {
    height: 100%;
    overflow: auto;
    padding-bottom: 4rem;

    button {
        cursor: pointer;
        border: none;
        font: inherit;
    }

    .new {
        display: flex;
        align-items: center;
        gap: $small;
        height: 2.5rem;
        padding: 0 1.1rem 0 0.9rem;
        border-radius: 1.25rem;
        background: #ededed;
        color: #0b0b0c;
        font-size: 14px;
        font-weight: 700;

        &:hover {
            background: #fff;
        }

        svg {
            width: 14px;
            height: 14px;
            fill: none;
            stroke: currentColor;
            stroke-width: 2.6;
            stroke-linecap: round;
        }
    }

    .toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 1rem;
        margin: 0 $medium 1.75rem;
        padding-bottom: 14px;
        border-bottom: 1px solid $gray5;
    }

    // same as the playlists page search
    .search {
        width: 16rem;
        max-width: 100%;
        background-color: $gray5;
        color: white;
        font-size: 0.95rem;
        font-weight: 500;
        padding: $medium;
        outline: none;
        appearance: none;
    }

    .controls {
        display: flex;
        align-items: center;
        gap: 6px;
    }

    // the folder view's sort dropdown width
    .collsort {
        width: 9rem;
    }

    .divider {
        width: 1px;
        height: 20px;
        margin: 0 6px;
        background: $gray5;
    }

    .viewbtn {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 32px;
        padding: 0;
        border-radius: 8px;
        background: transparent;
        color: $gray1;

        &:hover,
        &.active {
            background: $gray;
        }

        &.active {
            color: $white;
        }

        svg {
            width: 15px;
            height: 15px;
            fill: none;
            stroke: currentColor;
            stroke-width: 2;
            stroke-linecap: round;
        }
    }

    .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax($cardwidth, 1fr));
        gap: 2rem 0;

        @include mediumPhones {
            grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
        }
    }

    .rows {
        display: flex;
        flex-direction: column;
        padding: 0 $medium;
    }

    .row {
        display: grid;
        // the info column keeps one width, so the buttons before it stay put
        // 9rem fits "99 Albums · 99 Artists"
        grid-template-columns: 64px minmax(0, 1fr) max-content 9rem;
        gap: 18px;
        align-items: center;
        padding: 10px 12px;
    }

    .item {
        border-radius: 10px;

        & + .item {
            border-top: 1px solid $gray;
        }

        font-size: 13px;
        font-weight: 600;
        color: $white;

        &:hover,
        &:focus-within {
            background: $gray;

            .actions {
                visibility: visible;
            }
        }

        .cover {
            width: 64px;
            height: 64px;
            border-radius: 8px;
            object-fit: cover;
            background-color: $gray5;
            background-size: cover;
        }

        .text {
            display: flex;
            flex-direction: column;
            gap: 3px;
            min-width: 0;
        }

        .name {
            font-size: 15px;
        }

        .desc,
        .info {
            font-weight: 400;
            color: $gray1;
        }

        .info {
            margin-left: $small;
            white-space: nowrap;
        }

        .actions {
            display: flex;
            visibility: hidden;
            gap: 2px;

            button {
                display: flex;
                align-items: center;
                justify-content: center;
                width: 32px;
                height: 32px;
                padding: 0;
                border-radius: 8px;
                background: transparent;
                color: $gray1;

                &:hover {
                    background: $gray5;
                    color: $white;
                }

                &.delete:hover {
                    color: #ff6b61;
                }

                // the bin is drawn smaller inside its box than the pencil
                svg {
                    width: 20px;
                    height: 20px;
                }

                .pencil {
                    width: 13px;
                    height: 13px;
                }
            }
        }
    }

    .none {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: $small;
        padding: 60px 0;
        font-size: 13px;
        color: $gray1;
        text-align: center;

        b {
            font-size: 16px;
            color: $white;
        }
    }
}
</style>
