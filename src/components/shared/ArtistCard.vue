<template>
    <RouterLink
        :to="{
            name: Routes.artist,
            params: {
                hash: artist.artisthash,
            },
        }"
        class="artist-card"
        :class="{ 'context-menu-open': contextMenuFlag }"
        @contextmenu.prevent="showContextMenu"
    >
        <div class="image circular">
            <PersonImage class="artist-image circular" :image="artist.image" :name="artist.name" :tint="artist.tint" :blurhash="artist.blurhash" />
            <div
                class="overlay circular"
                :style="{
                    background: `linear-gradient(to top, ${artist.color} 20%, transparent)`,
                }"
            ></div>
            <PlayBtn :artisthash="artist.artisthash" :artistname="artist.name" :source="playSources.artist" />
        </div>
        <div v-if="artist.help_text" class="rhelp t-center">
            <span class="help" :class="{ keep: !artist.time }">{{ artist.help_text }}</span>
            <span class="time">{{ artist.time }}</span>
        </div>
        <div class="artist-name t-center">
            {{ artist.name }}
        </div>
        <div v-if="showTrackcount && artist.trackcount" class="racount t-center">
            {{ $t('ArtistCard.TrackCount', {count: artist.trackcount}, artist.trackcount) }}
        </div>
    </RouterLink>
</template>

<script setup lang="ts">
import { Artist } from '@/interfaces'
import { Routes } from '@/router'

import { playSources } from '@/enums'
import PersonImage from './PersonImage.vue'
import PlayBtn from './PlayBtn.vue'
import { ref } from 'vue'
import { showArtistContextMenu } from '@/helpers/contextMenuHandler'

const contextMenuFlag = ref(false)

const props = defineProps<{
    artist: Artist
    // Artist cards from the server always carry a trackcount; show it only where a view asks for it.
    showTrackcount?: boolean
}>()

const showContextMenu = (e: MouseEvent) => {
    showArtistContextMenu(e, contextMenuFlag, props.artist.artisthash, props.artist.name)
}
</script>

<style lang="scss">
.artist-card {
    overflow: hidden;
    position: relative;

    border-radius: $medium;
    justify-content: center;
    padding: $medium !important;
    font-size: 0.95rem;
    font-weight: 700;
    height: max-content;
    transition: background-color 0.2s ease-out;

    &.context-menu-open {
        background-color: $gray5;
    }

    .image {
        position: relative;
        margin-bottom: $small;

        .overlay {
            position: absolute;
            width: 100%;
            height: 100%;
            top: 0;
            opacity: 0;
            transition: opacity 0.25s ease;
        }
    }

    $btnwidth: 4rem;

    .play-btn {
        opacity: 0;
        position: absolute;
        width: 4rem;
        bottom: 0;
        left: calc(50% - ($btnwidth / 2));
        transition: all 0.25s;
    }

    &:hover {
        background-color: $gray5;

        .play-btn {
            opacity: 1;
            transform: translateY(-1.25rem);
        }

        .overlay {
            opacity: 1;
        }
    }

    .artist-image {
        display: block;
        width: 100%;
        aspect-ratio: 1;
        transition: all 0.5s ease-in-out;
        object-fit: cover;
    }

    // initials in place of a missing image keep their own centring
    .artist-image.person-initials {
        display: flex;
    }

    .rhelp {
        margin-top: $medium;
    }

    .artist-name {
        word-break: break-word;
    }

    .racount {
        font-size: 12px;
        color: #ffffffbf;
    }
}
</style>
