<template>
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
</template>

<script setup lang="ts">
import { Track } from "@/interfaces";

import ArtistName from "../ArtistName.vue";
import MasterFlag from "../MasterFlag.vue";
import ExplicitIcon from "@/assets/icons/explicit.svg";

defineProps<{
  track: Track;
}>();

defineEmits<{
  (e: "play"): void;
}>();
</script>

<style lang="scss">
.songlist-item .song-title {
  display: flex;
  flex-direction: column;
  gap: 2px;
  cursor: pointer;

  .with-flag {
    display: flex;
    align-items: center;
  }

  .explicit-icon {
    margin-left: $small;
  }
}
</style>
