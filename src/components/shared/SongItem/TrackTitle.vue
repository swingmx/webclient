<template>
  <div class="tracktitle flex">
    <div class="thumbnail" @click.prevent="$emit('play')">
      <img :src="imguri + track.image" :style="blurhashStyle(track.blurhash)" class="album-art image rounded-sm" />
      <PlayingIndicator :active="is_current" :playing="is_current_playing" />
    </div>
    <div v-tooltip class="song-title">
      <div class="with-flag" @click.prevent="$emit('play')">
        <span class="title ellip">
          {{ track.title }}
        </span>
        <ExplicitIcon  class="explicit-icon" v-if="track.explicit" />
        <MasterFlag :bitrate="track.bitrate" />
      </div>
      <div class="isSmallArtists">
        <ArtistName :artists="track.artists" :albumartists="track.albumartists" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Track } from "@/interfaces";
const imguri = paths.images.thumb.small;

import ArtistName from "../ArtistName.vue";
import PlayingIndicator from "./PlayingIndicator.vue";
import MasterFlag from "../MasterFlag.vue";
import ExplicitIcon from "@/assets/icons/explicit.svg";

import { paths } from "@/config";
import blurhashStyle from "@/utils/blurhashStyle";

defineProps<{
  track: Track;
  is_current: boolean;
  is_current_playing: boolean;
}>();

defineEmits<{
  (e: "play"): void;
}>();
</script>

<style lang="scss">
.songlist-item > .tracktitle {
  position: relative;
  align-items: center;

  .explicit-icon {
    margin-left: $small;
  }

  .thumbnail {
    margin-right: $medium;
    display: flex;

    .album-art {
      width: 3rem;
      height: 3rem;
      object-fit: cover;
      object-position: top left;
      cursor: pointer;
      z-index: 20;
      border-radius: 4px;
    }

    .now-playing-track-indicator {
      position: absolute;
      left: $small;
      top: $small;
      z-index: 20;
    }

    @include smallerPhones {
      margin-right: $small;
    }
  }

  .song-title {
    display: flex;
    flex-direction: column;
    gap: 2px;
    cursor: pointer;

    .with-flag {
      display: flex;
      align-items: center;
    }
  }
}
</style>
