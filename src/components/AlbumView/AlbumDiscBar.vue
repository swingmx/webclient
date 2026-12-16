<template>
    <div v-if="album_disc.is_album_disc_number" class="album_disc_header no-select">
        <div class="disc_number">
            {{ $t('AlbumView.DiskNumber', { num: album_disc.album_page_disc_number }) }}
            <span @click="$emit('playDisc', album_disc.album_page_disc_number || 0)" class="play">
                <PlaySvg /> {{ $t('AlbumView.PlayDisc') }} {{ album_disc.album_page_disc_number }}</span
            >
        </div>
        <div class="play"></div>
    </div>
</template>

<script setup lang="ts">
import PlaySvg from '@/assets/icons/play.svg'
import { AlbumDisc } from '@/interfaces'

defineProps<{
    album_disc: AlbumDisc
}>()

defineEmits<{
    (e: 'playDisc', disc_number: number): void
}>()
</script>

<style lang="scss">
.album_disc_header {
    display: grid;
    grid-template-columns: 1fr max-content;
    align-items: center;
    padding-left: 1rem;
    // padding, not margin: the virtual list measures this box, and a margin falls outside it
    padding-top: $small;
    box-sizing: content-box;
    height: $song-item-height;

    .disc_number {
        font-size: $medium;
        font-weight: 500;
        opacity: 0.75;
        display: flex;
    }

    .play {
        margin-left: $small;
        opacity: 0;
        cursor: pointer;
        display: flex;
        align-items: center;
        transition: opacity 0.2s ease-out;

        svg {
            height: 12px;
        }
    }

    @media only screen and (max-width: 724px) {
        padding-left: 0.5rem !important;
    }

    &:hover {
        .play {
            opacity: 1;
        }
    }
}
</style>
