<template>
  <div class="albumlistviewhead">
    <GenericHeader>
      <template #name>{{ $t(name, total) }}</template>
      <template #description>
        {{ $t('Views.Header.TotalAlbumAndArtists', { tot: total.toLocaleString(), what: $t(name, total).toLowerCase() }) }}
      </template>
    </GenericHeader>
  </div>
</template>

<script setup lang="ts">
import GenericHeader from "@/components/shared/GenericHeader.vue";

defineProps<{
  total: number;
  // the locale key of what the list holds, singular | plural
  name: string;
}>();
</script>
