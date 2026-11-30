<template>
    <CardGridPage :items="collection.collection?.items || []">
        <template #header>
            <header v-if="info" class="collection-header">
                <div class="mosaic" :title="$t('CollectionView.PasteTarget')" @click="pasteTarget?.focus()">
                    <img
                        v-if="collection.localImage || info.extra.image"
                        :src="collection.localImage || paths.images.collection + info.extra.image"
                        :style="blurhashStyle(info.extra.blurhash)"
                    />
                    <div v-else class="empty"></div>
                    <PasteTarget ref="pasteTarget" :label="$t('CollectionView.PasteTarget')" @image="updatePage" @enter="updatePage()" />
                </div>
                <div class="about">
                    <section class="text">
                        <div class="kicker">{{ $t('CollectionView.Kicker') }}</div>
                        <h1 class="ellip2">{{ info.name }}</h1>
                        <div v-if="info.extra.description" class="description ellip2">{{ info.extra.description }}</div>
                        <div v-if="counts" class="counts">{{ counts }}</div>
                    </section>
                    <div class="buttons">
                        <PlayBtnRect :source="playSources.collection" :bg_color="'#fff'" />
                        <ShuffleBtn :source="playSources.collection" />
                        <button
                            v-wave
                            class="shufflebtn-rect circular"
                            :title="$t('CollectionView.Edit')"
                            :aria-label="$t('CollectionView.Edit')"
                            @click="updatePage()"
                        >
                            <PencilSvg class="edit-icon" />
                        </button>
                        <button
                            v-wave
                            class="shufflebtn-rect circular"
                            :title="$t('Common.Delete')"
                            :aria-label="$t('Common.Delete')"
                            @click="deletePage"
                        >
                            <DeleteSvg />
                        </button>
                    </div>
                </div>
            </header>
        </template>
    </CardGridPage>
</template>

<script setup lang="ts">
import blurhashStyle from '@/utils/blurhashStyle'
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'

import DeleteSvg from '@/assets/icons/delete.svg'
import PencilSvg from '@/assets/icons/pencil.svg'
import PasteTarget from '@/components/shared/PasteTarget.vue'
import PlayBtnRect from '@/components/shared/PlayBtnRect.vue'
import ShuffleBtn from '@/components/shared/ShuffleBtn.vue'
import CardGridPage from '@/views/SearchView/CardGridPage.vue'

import { paths } from '@/config'
import { playSources } from '@/enums'
import { useT } from '@/i18n'
import useModal from '@/stores/modal'
import useCollection from '@/stores/pages/collections'

const { t } = useT()
const modal = useModal()
const collection = useCollection()

const info = computed(() => (collection.collection?.id ? collection.collection : null))
const pasteTarget = ref<InstanceType<typeof PasteTarget>>()

const counts = computed(() => {
    const items = info.value?.items || []
    const albums = items.filter(item => 'albumhash' in item).length
    const artists = items.filter(item => 'artisthash' in item).length

    return [
        albums ? t('CollectionView.AlbumCount', { n: albums }, albums) : '',
        artists ? t('CollectionView.ArtistCount', { n: artists }, artists) : '',
    ]
        .filter(Boolean)
        .join(' · ')
})

onMounted(async () => {
    const route = useRoute()
    const collection_id = route.params.collection as string
    collection.fetchCollection(collection_id)
})

function updatePage(image: File | null = null) {
    modal.showCollectionModal({
        collection: collection.collection,
        image,
    })
}

function deletePage() {
    modal.showCollectionModal({
        collection: collection.collection,
        delete: true,
    })
}
</script>

<style lang="scss">
.collection-header {
    display: flex;
    gap: 2rem;
    padding: 1rem $medium 2rem $medium;

    .mosaic {
        position: relative;
        flex-shrink: 0;
        width: 13.75rem;
        aspect-ratio: 1;
        border-radius: 1rem;
        outline: 2px solid transparent;
        outline-offset: 4px;
        cursor: pointer;

        img,
        .empty {
            display: block;
            width: 100%;
            height: 100%;
            border-radius: inherit;
            object-fit: cover;
        }

        .empty {
            background: repeating-linear-gradient(135deg, $gray4 0 6px, $gray5 6px 12px);
        }

        &:focus-within {
            outline-color: color-mix(in srgb, $white 45%, transparent);
        }
    }

    .about {
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        gap: 1rem;
        min-width: 0;
    }

    .text {
        display: flex;
        flex-direction: column;
        gap: $small;
    }

    .kicker,
    .counts {
        font-size: small;
        font-weight: 700;
        text-transform: capitalize;
    }

    .kicker {
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: $gray1;
    }

    h1 {
        margin: 0 0 0 -1px;
        font-size: 3.5rem;
        font-weight: 700;
        line-height: 1.1;
        color: $white;
    }

    .description {
        opacity: 0.8;
    }

    .counts {
        color: $gray1;
    }

    .buttons {
        display: flex;
        align-items: center;
        gap: $small;

        .edit-icon {
            width: 0.85rem;
            height: 0.85rem;
        }
    }

    @include allPhones {
        flex-direction: column;
        padding-top: 2rem;

        .mosaic {
            width: 10rem;
        }
    }
}
</style>
