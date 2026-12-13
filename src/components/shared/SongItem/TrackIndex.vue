<template>
  <div
    class="index t-center ellip"
    @click.prevent="$emit('addToFav')"
    @dblclick.prevent.stop="() => {}"
    :class="{ 'ready': !showInlineFavIcon }"
  >
    <div class="text">
      <PlayingIndicator v-if="current" :active="true" :playing="!!playing" />
      <template v-else>{{ index }}</template>
    </div>
    <div class="heart-icon" v-if="!showInlineFavIcon">
      <HeartSvg :state="is_fav" :no_emit="true" />
    </div>
  </div>
</template>

<script setup lang="ts">
import HeartSvg from "../HeartSvg.vue";
import PlayingIndicator from "./PlayingIndicator.vue";

defineProps<{
  index: number | string;
  is_fav: boolean | undefined;
  showInlineFavIcon: boolean;
  // rows without artwork show the wave here in place of the number
  current?: boolean;
  playing?: boolean;
}>();

defineEmits<{
  (e: "addToFav"): void;
}>();
</script>

<style lang="scss">
.index .now-playing-track-indicator {
  margin: 0 auto;
}
</style>
