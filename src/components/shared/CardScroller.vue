<template>
    <div class="cardscroller" :class="{ grid }">
        <div v-if="!grid" class="rinfo">
            <div class="rtitle">
                <b>
                    <RouterLink :to="route || ''">
                        {{ title }}
                    </RouterLink>
                </b>
                <!-- INFO: This SEE ALL is shown when there's no description. Eg. in favorites page -->
                <SeeAll
                    v-if="!description && route && itemlist.length >= maxAbumCards"
                    :route="route"
                    :text="seeAllText"
                />
            </div>
            <div v-if="description" class="rdesc">
                <RouterLink :to="route || ''">
                    {{ description }}
                </RouterLink>
                <!-- INFO: This SEE ALL is shown when there's a description. Eg. in the home page -->
                <SeeAll v-if="route && itemlist.length >= maxAbumCards" :route="route" :text="seeAllText" />
            </div>
        </div>
        <div class="recentitems">
            <component
                :is="getComponent(i.type)"
                v-for="(i, index) in grid ? itemlist : itemlist.slice(0, maxAbumCards)"
                :key="i"
                class="hlistitem"
                v-bind="getProps(i)"
                @playThis="() => $emit('playThis', index)"
            ></component>
        </div>
    </div>
</template>

<script setup lang="ts">
import { playSources } from '@/enums'
import { maxAbumCards } from '@/stores/content-width'

import { computed } from 'vue'
import PlaylistCard from '../PlaylistsList/PlaylistCard.vue'
import SeeAll from '../shared/SeeAll.vue'
import AlbumCard from './AlbumCard.vue'
import ArtistCard from './ArtistCard.vue'
import CardContent from './CardContent.vue'
import FavoritesCard from './FavoritesCard.vue'
import FolderCard from './FolderCard.vue'
import TrackCard from './TrackCard.vue'
import MixCard from '@/components/Mixes/MixCard.vue'
import WorkCard from '@/components/Classical/WorkCard.vue'
import CollectionCard from '@/components/Collections/CollectionCard.vue'

const props = defineProps<{
    title: string
    description?: string
    items: {
        type: string
        item?: any
        with_helptext?: boolean
    }[]
    playSource?: playSources
    child_props?: any
    route?: string
    seeAllText?: string
    // every item, wrapped into rows, with no heading
    grid?: boolean
}>()

defineEmits<{
    playThis: (index: number) => void
}>()

const itemlist = computed(() => {
    if (!props.items.length) {
        const items = Array.from(Array(maxAbumCards.value)).fill({
            type: 'placeholder',
            with_helptext: true,
        })

        return items
    }

    return props.items
})

function getComponent(type: string) {
    if (type == 'placeholder') {
        return CardContent
    }

    switch (type) {
        case 'album':
            return AlbumCard
        case 'track':
            return TrackCard
        case 'artist':
            return ArtistCard
        case 'folder':
            return FolderCard
        case 'playlist':
            return PlaylistCard
        case 'favorite':
        case 'library':
            return FavoritesCard
        case 'mix':
            return MixCard
        case 'collection':
            return CollectionCard
        case 'work':
        case 'recording':
            return WorkCard
    }
}

function getProps(item: { type: string; item?: any; with_helptext?: boolean }) {
    if (item.type == 'placeholder') {
        return {
            with_helptext: item.with_helptext,
        }
    }

    switch (item.type) {
        case 'album':
            return {
                album: item.item,
                ...props.child_props,
            }
        case 'track':
            return {
                track: item.item,
                playSource: props.playSource,
            }
        case 'artist':
            return {
                artist: item.item,
            }
        case 'folder':
            return {
                folder: item.item,
            }
        case 'playlist':
            return {
                playlist: item.item,
            }
        case 'favorite':
            return {
                item: item.item,
            }
        case 'library':
            return {
                item: item.item,
                library: true,
            }
        case 'mix':
            return {
                mix: item.item,
            }
        case 'collection':
            return {
                collection: item.item,
            }
        case 'work':
            return {
                work: item.item,
            }
        case 'recording':
            return {
                work: item.item,
                cover: true,
            }
    }
}
</script>

<style lang="scss">
.cardscroller {
    padding: 1.5rem 0;

    // one row; cards past the columns that fit are cropped, not wrapped
    .recentitems {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax($cardwidth, 1fr));
        grid-template-rows: auto;
        grid-auto-rows: 0;
        gap: 0;
        overflow: hidden;

        @include mediumPhones {
            grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
        }
    }

    &.grid .recentitems {
        grid-auto-rows: auto;
        row-gap: 2rem;
    }

    .p-card {
        background-color: transparent;
    }

    .rinfo {
        padding: 0 $medium;
        margin-bottom: $medium;

        .rtitle {
            font-size: 1.15rem;
            display: flex;
            align-items: baseline;
            justify-content: space-between;
        }

        .rdesc {
            font-size: 0.9rem;
            color: rgba(255, 255, 255, 0.747);
            display: flex;
            align-items: baseline;
            justify-content: space-between;
        }
    }

    .to_playlist {
        background-color: #fff;
        color: #000;
        border: 1px solid #fff;
        padding: 1.25rem 2rem;
        margin: 1rem;
    }

    .hlistitem {
        // TODO: Handle when there's no time
        // INFO: Set the time to display none by default

        .rhelp .time {
            display: none;
        }

        &:hover {
            // INFO: Set the help text to display none on hover
            .rhelp .help {
                display: none;
            }

            .keep {
                display: block !important;
            }

            // INFO: Set the time to display block on hover
            .rhelp .time {
                display: block;
            }
        }
    }
}
</style>
