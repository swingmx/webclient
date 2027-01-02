<template>
  <div class="content-page artistdiscogview">
    <GenericHeader>
      <template #name>{{ getTypeName(type) }}</template>
      <template #description>
        <RouterLink
          :to="{
            name: Routes.artist,
            params: {
              hash: hash,
            },
          }"
          >{{ route.query.artist }}</RouterLink
        >
        • {{ artist.toShow.length }}
        <span class="caps">{{ getTypeString(type) }}</span></template
      >
    </GenericHeader>
    <GenericTabs
      :items="
        Object.values(discographyAlbumTypes).filter((type) => artist.hasType(type)).map((type) => ({
          title: type,
          params: {
            hash: hash,
            type: type,
          },
          query: { artist: route.query.artist },
        }))
      "
      :active="
        (item) => {
          return item.title == type;
        }
      "
      :route="Routes.artistDiscography"
    /><br />
    <div v-if="artist.toShow.length" class="cards">
      <AlbumCard
        v-for="album in artist.toShow.sort((a, b) => parseInt(b.date) - parseInt(a.date))"
        :key="album.albumhash"
        :album="album"
        :artist_page="true"
        :show_date="true"
      />
    </div>
    <NoItems
      v-else
      :title="$t('Views.ArtistDiscography.NoContributions')"
      :flag="!artist.toShow.length"
      :icon="AlbumSvg"
      :description="$t('Views.ArtistDiscography.NoContributionsDesc', {type: getTypeName(type), artist: route.query.artist})"
    />
  </div>
</template>

<script setup lang="ts">
import { Routes } from "@/router";
import { onMounted, ref } from "vue";
import { onBeforeRouteUpdate, useRoute } from "vue-router";

import { discographyAlbumTypes } from "@/enums";
import { pageRestoring } from "@/composables/pageCache";
import useArtistDiscography from "@/stores/pages/artistDiscog";
import updatePageTitle from "@/utils/updatePageTitle";

import AlbumSvg from "@/assets/icons/album.svg";
import AlbumCard from "@/components/shared/AlbumCard.vue";
import GenericHeader from "@/components/shared/GenericHeader.vue";
import GenericTabs from "@/components/shared/GenericTabs.vue";
import NoItems from "@/components/shared/NoItems.vue";
import { useT } from "@/i18n";

const { t } = useT();
const route = useRoute();
const artist = useArtistDiscography();

// kept per page: a cached page still renders after the route moves to one without these params
const hash = ref(route.params.hash as string);
const type = ref(route.params.type as string);

function getTypeString(type: string) {
  if (type === "all") return t('Views.ArtistDiscography.Contributions');
  return getTypeName(type);
}

function getTypeName(type: string | string[]) {
  switch (type) {
    case "all":
      return t('Views.ArtistDiscography.AllAlbums');
    case discographyAlbumTypes.albums:
      return t('Common.Album', 2);
    case discographyAlbumTypes.EPs_and_singles:
      return t('Common.Singles');
    case discographyAlbumTypes.appearances:
      return t('Common.Appearances');
    case discographyAlbumTypes.classical:
      return t('Views.ComposerView.ClassicalAlbums');
    case discographyAlbumTypes.live:
      return t('Views.ComposerView.LiveAlbums');
    case discographyAlbumTypes.soundtracks:
      return t('Views.ComposerView.Soundtracks');
    case discographyAlbumTypes.compilations:
      return t('Common.Compilations', 2);
    default:
      return String(type);
  }
}

onMounted(() => {
  updatePageTitle(t("Common.Discography", {artist: route.params.artist || ""}));
  artist.fetchAlbums(hash.value);
});

onBeforeRouteUpdate((to, from, next) => {
  hash.value = to.params.hash as string;
  type.value = to.params.type as string;
  if (pageRestoring()) return next();
  artist.setAlbums(to.params.type as string);
  next();
});

</script>

<style lang="scss">
.artistdiscogview {
  height: 100%;
  overflow: auto;

  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax($cardwidth, 1fr));
    gap: 2rem 0;

    @include mediumPhones {
      grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
    }
  }

  .generichead {
    h1,
    .caps {
      text-transform: capitalize;
    }
  }

  .generictabs {
    padding: 0 1rem;
    text-transform: capitalize;
  }

  .nothing {
    height: max-content;
    padding-top: 5rem;
  }
}
</style>
