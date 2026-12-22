<template>
    <div class="person-header">
        <EditableImage
            class="portrait circular shadow-lg"
            :editable="canEdit"
            @image="file => modal.showEditArtistModal(file)"
            @enter="modal.showEditArtistModal()"
        >
            <img v-if="store.imageOverride" class="circular" :src="store.imageOverride" alt="" />
            <PersonImage v-else class="circular" size="large" :image="image" :name="page.name" :tint="page.tint" :blurhash="page.blurhash" />
        </EditableImage>
        <div class="info">
            <div class="kicker">
                <span class="kind">{{ page.type === 'composer' ? $t('Views.ComposerView.Composer') : $t('Views.ComposerView.Performer') }}</span>
                <template v-for="part in kicker" :key="part">
                    <span class="dot">·</span>
                    <span>{{ part }}</span>
                </template>
            </div>
            <div class="name">{{ page.name }}</div>
            <!-- a performer's kicker already says what they play -->
            <div v-if="summary && page.type === 'composer'" class="summary">{{ summary }}</div>
            <div class="buttons">
                <PlayBtnRect bg_color="#fff" @click="$emit('play', false)" />
                <!-- says what it shuffles: whole works, not their movements -->
                <button v-wave class="shufflebtn-rect shuffleworks circular" @click="$emit('play', true)">
                    <ShuffleSvg />
                    {{ page.type === 'composer' ? $t('Views.ComposerView.ShuffleWorks') : $t('Views.ComposerView.Shuffle') }}
                </button>
                <button v-wave class="shufflebtn-rect morebtn circular" :class="{ context_menu_showing }" @click="showContext">
                    <MoreSvg />
                </button>
                <HeartSvg :state="page.is_favorite ?? false" @handleFav="toggleFavorite" />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { favType } from '@/enums'
import { useT } from '@/i18n'
import favoriteHandler from '@/helpers/favoriteHandler'
import { ClassicalPersonPage } from '@/interfaces'
import useAuthStore from '@/stores/auth'
import useModalStore from '@/stores/modal'
import useArtistStore from '@/stores/pages/artist'
import { showArtistContextMenu } from '@/helpers/contextMenuHandler'
import { computed, ref } from 'vue'

import HeartSvg from '@/components/shared/HeartSvg.vue'
import EditableImage from '@/components/shared/EditableImage.vue'
import PersonImage from '@/components/shared/PersonImage.vue'
import PlayBtnRect from '@/components/shared/PlayBtnRect.vue'

import MoreSvg from '@/assets/icons/more.svg'
import ShuffleSvg from '@/assets/icons/shuffle.svg'

const props = defineProps<{
    page: ClassicalPersonPage
}>()

defineEmits<{
    // eslint-disable-next-line no-unused-vars
    (event: 'play', shuffle: boolean): void
}>()

const store = useArtistStore()
const modal = useModalStore()
const auth = useAuthStore()
const canEdit = computed(() => auth.is_admin)
// a saved edit updates `info`, which holds this person's image from then on
const image = computed(() => (store.info.artisthash === props.page.artisthash ? store.info.image : props.page.image))

function toggleFavorite() {
    const store = useArtistStore()
    const person = store.person
    if (!person) return
    favoriteHandler(
        person.is_favorite,
        person.type === 'composer' ? favType.composer : favType.artist,
        person.artisthash,
        () => (person.is_favorite = true),
        () => (person.is_favorite = false)
    )
}

const { t } = useT()
const context_menu_showing = ref(false)

// the birthplace is told in the line under the name, so the kicker leaves it out
const kicker = computed(() => props.page.kicker.filter(part => part !== props.page.birthplace))

// "1678 – 1741 · Catholic priest, Violinist and Chapelmaster born in Venice", from whatever the server sent
const summary = computed(() => {
    const words = props.page.chips.slice(0, 3)
    const last = words.pop()
    const described = [
        last && (words.length ? `${words.join(', ')} ${t('Views.ComposerView.And')} ${last}` : last),
        props.page.birthplace && t('Views.ComposerView.BornIn', { place: props.page.birthplace }),
    ]
        .filter(Boolean)
        .join(' ')
    return [props.page.years, described.charAt(0).toUpperCase() + described.slice(1)].filter(Boolean).join(' · ')
})

function showContext(e: MouseEvent) {
    showArtistContextMenu(e, context_menu_showing, props.page.artisthash, props.page.name)
}

</script>

<style lang="scss">
.person-header {
    display: grid;
    grid-template-columns: max-content 1fr;
    // the portrait and the space after it are those of the artist page's round image
    gap: 2rem;
    align-items: center;
    padding: 1rem 1rem;

    .portrait {
        width: 11rem;
        height: 11rem;
        background-color: $gray4;

        img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }
    }

    .info {
        display: flex;
        flex-direction: column;
        gap: $small;
        min-width: 0;
    }

    .kicker {
        font-size: 12px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: $gray1;

        .kind {
            color: $white;
            font-weight: 700;
        }

        .dot {
            margin: 0 $small;
        }
    }

    .name {
        font-size: 3.75rem;
        font-weight: 700;
        line-height: 1.1;
    }

    .summary {
        color: $gray1;
    }

    .buttons {
        display: flex;
        align-items: center;
        gap: $small;
        margin-top: $small;
    }

    .shuffleworks {
        width: auto;
        gap: $small;
        padding: 0 1rem 0 0.75rem;
    }

    .morebtn {
        width: 2rem;

        // the icon is drawn at this size and is cut off at any other
        svg {
            width: 1.5rem;
            height: 1.5rem;
        }
    }

    @include largePhones {
        grid-template-columns: 1fr;
        gap: 1.5rem;

        .portrait {
            margin: 0 auto;
        }

        .name {
            font-size: 2rem;
        }
    }
}
</style>
