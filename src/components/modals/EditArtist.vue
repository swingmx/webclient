<template>
    <div ref="dialog" class="m-dialog edit-artist-dialog" tabindex="-1">
        <div class="m-body">
            <ImagePicker
                v-model="image"
                v-model:cropping="cropping"
                class="round"
                :src="creating ? '' : store.imageUrl"
                :file="props.image"
            >
                <template #placeholder>
                    <div class="ea-placeholder">{{ initial }}</div>
                </template>
                <template #actions>
                    <button
                        v-if="collective && !creating"
                        class="m-btn secondary"
                        :disabled="useGrid && !image"
                        @click="resetToGrid"
                    >
                        {{ $t('EditArtist.UseGrid') }}
                    </button>
                </template>
            </ImagePicker>

            <section v-show="!cropping">
                <label class="m-label" for="ea-display-name">
                    {{ $t(collective ? 'EditArtist.Name' : 'EditArtist.DisplayName') }}
                </label>
                <input
                    id="ea-display-name"
                    ref="nameInput"
                    v-model="name"
                    class="m-input"
                    type="text"
                    spellcheck="false"
                    maxlength="200"
                    autocomplete="off"
                    :placeholder="creating ? '' : store.info.name"
                />
                <div v-if="!collective" class="ea-help tertiary">{{ $t('EditArtist.DisplayNameHelp') }}</div>
            </section>

            <section v-if="collective" v-show="!cropping">
                <div class="m-label ea-members-label">
                    {{ $t('EditArtist.Artists') }}
                    <span>{{ $t('EditArtist.ArtistCount', { n: members.length }, members.length) }}</span>
                </div>
                <div class="ea-members">
                    <div v-for="member in members" :key="member.hash" class="ea-member">
                        <PersonImage class="ea-avatar" :image="member.image" :name="member.name" size="small" />
                        <span class="ea-member-name ellip">{{ member.name }}</span>
                        <span v-if="member.trackcount" class="ea-member-count">
                            {{ $t('Common.TrackCount', { count: member.trackcount }, member.trackcount) }}
                        </span>
                        <button
                            class="m-close"
                            :disabled="members.length === 1"
                            :aria-label="$t('EditArtist.RemoveArtist', { artist: member.name })"
                            @click="members = members.filter(m => m.hash !== member.hash)"
                        >
                            <svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" /></svg>
                        </button>
                    </div>
                </div>
            </section>

            <section v-if="collective" v-show="!cropping">
                <div class="m-label">{{ $t('EditArtist.AddArtists') }}</div>
                <label class="ea-member-search">
                    <svg viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5 14 14" /></svg>
                    <input
                        v-model="query"
                        type="text"
                        autocomplete="off"
                        spellcheck="false"
                        :placeholder="$t('EditArtist.AddArtist')"
                        :aria-label="$t('EditArtist.AddArtist')"
                        @keydown.enter.stop.prevent="candidates[0] && addMember(candidates[0])"
                    />
                </label>
                <div class="ea-members ea-results">
                    <div v-if="!candidates.length" class="ea-results-empty">
                        {{ $t(query.trim() ? 'EditArtist.NoArtists' : 'EditArtist.AddArtist') }}
                    </div>
                    <div v-for="artist in candidates" :key="artist.hash" class="ea-member">
                        <PersonImage
                            class="ea-avatar"
                            :image="paletteImage(artist)"
                            :name="artist.name"
                            :blurhash="artist.blurhash"
                            size="small"
                        />
                        <span class="ea-member-name ellip">{{ artist.name }}</span>
                        <button class="m-btn primary ea-add" @click="addMember(artist)">
                            {{ $t('EditArtist.Add') }}
                        </button>
                    </div>
                </div>
            </section>
        </div>

        <footer v-show="!cropping" class="m-footer">
            <button v-if="collective && !creating" class="m-btn danger" :disabled="saving" @click="deleteCollective">
                {{ $t(confirmingDelete ? 'EditArtist.ConfirmDelete' : 'EditArtist.DeleteCollective') }}
            </button>
            <button class="m-btn ghost" @click="close">{{ $t('EditArtist.Cancel') }}</button>
            <button class="m-btn primary" :disabled="!dirty" @click="save">
                {{ $t(creating ? 'EditArtist.Create' : 'EditArtist.Save') }}
            </button>
        </footer>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch, watchEffect } from 'vue'
import { useRouter } from 'vue-router'

import { useT } from '@/i18n'
import { ArtistEditData } from '@/requests/artists'
import { Routes } from '@/router'
import useCommandPalette, { PaletteArtist } from '@/stores/commandPalette'
import useModalStore from '@/stores/modal'
import useArtistStore, { ArtistEdits } from '@/stores/pages/artist'

import ImagePicker from '../shared/ImagePicker.vue'
import PersonImage from '../shared/PersonImage.vue'

const props = defineProps<{
    image?: File | null
    // the first artist of a collective to create; nothing is saved until the form is
    firstMember?: { hash: string; name: string }
}>()

const emit = defineEmits<{
    (e: 'hideModal'): void
}>()

const { t } = useT()
const store = useArtistStore()
const modal = useModalStore()

const dialog = ref<HTMLElement>()
const nameInput = ref<HTMLInputElement>()

const router = useRouter()
const palette = useCommandPalette()

// a collective edits its own name and members; an artist only its display name
const creating = computed(() => !!props.firstMember)
const collective = computed(() => creating.value || !!store.info.members)
const title = computed(() =>
    creating.value ? 'EditArtist.NewCollectiveTitle' : collective.value ? 'EditArtist.CollectiveTitle' : 'EditArtist.Title'
)

const savedName = () => {
    if (creating.value) return ''
    return collective.value ? store.info.name : store.info.display_name || ''
}

interface Member {
    hash: string
    name: string
    image: string
    trackcount?: number
}

const savedMembers = (): Member[] =>
    props.firstMember
        ? [{ ...props.firstMember, image: `${props.firstMember.hash}.webp` }]
        : (store.info.members ?? []).map(m => ({ hash: m.artisthash, name: m.name, image: m.image, trackcount: m.trackcount }))

const members = ref<Member[]>(savedMembers())
const query = ref('')
const useGrid = ref(false)
const confirmingDelete = ref(false)

const paletteImage = (artist: PaletteArtist) => `${artist.hash}.webp${artist.image ? `?${artist.image}` : ''}`

// the command palette's artists, without collectives and current members
const candidates = computed(() => {
    if (!query.value.trim()) return []
    const taken = new Set(members.value.map(m => m.hash))

    return palette.results
        .filter((r): r is PaletteArtist => r.type === 'artist' && !r.members && !taken.has(r.hash))
        .slice(0, 20)
})

watch(query, q => palette.search(q))

function addMember(artist: PaletteArtist) {
    members.value = [...members.value, { hash: artist.hash, name: artist.name, image: paletteImage(artist) }]
}

const membersDirty = computed(
    () => creating.value || members.value.map(m => m.hash).join() !== savedMembers().map(m => m.hash).join()
)

// the cropped image waiting to be saved
const image = ref<File | null>(null)
const cropping = ref(false)
const name = ref(savedName())
const saving = ref(false)

const initial = computed(() => ((creating.value ? name.value : store.info.name) || '?').trim().charAt(0).toUpperCase())

watchEffect(() => {
    if (cropping.value) return modal.setTitle(t('EditArtist.CropTitle'), t('EditArtist.CropSubtitle'))
    modal.setTitle(t(title.value), creating.value ? '' : store.info.name)
})

const nameDirty = computed(() => name.value.trim() !== savedName())
const dirty = computed(() => {
    if (collective.value && !name.value.trim()) return false
    return !!image.value || nameDirty.value || membersDirty.value || useGrid.value
})

function resetToGrid() {
    image.value = null
    useGrid.value = true
}

// a new collective's hash: 16 hex characters, like an artist's
const randomHash = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('')

/**
 * Deletes the collective on the second click and leaves its page.
 */
async function deleteCollective() {
    if (!confirmingDelete.value) {
        confirmingDelete.value = true
        return
    }

    saving.value = true
    const deleted = await store.saveCollective(store.info.artisthash, { members: [] })
    saving.value = false

    if (deleted) {
        close()
        router.replace({ name: Routes.ArtistList })
    }
}

/**
 * Enter saves and Esc closes; the crop step handles its own keys.
 */
function onKeydown(e: KeyboardEvent) {
    if (cropping.value) return

    if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        close()
        return
    }

    if (e.key !== 'Enter' || e.repeat || e.isComposing) return
    if ((e.target as HTMLElement)?.closest('button')) return

    e.preventDefault()
    e.stopPropagation()
    save()
}

function close() {
    emit('hideModal')
}

/**
 * Hands the edits to the store, which shows them right away and saves them, then closes.
 */
async function save() {
    if (!dirty.value || saving.value) return
    saving.value = true

    try {
        if (collective.value) {
            const data: ArtistEditData = {}
            if (nameDirty.value) data.display_name = name.value.trim()
            if (membersDirty.value) data.members = members.value.map(m => m.hash)
            if (useGrid.value && !image.value) data.use_grid = true

            const hash = creating.value ? randomHash() : store.info.artisthash
            const saved = await store.saveCollective(hash, data, image.value ?? undefined)

            if (!saved) {
                saving.value = false
                return
            }

            close()
            if (creating.value) router.push({ name: Routes.artist, params: { hash } })
            return
        }

        const edits: ArtistEdits = { artisthash: store.info.artisthash }

        if (image.value) edits.image = image.value

        if (nameDirty.value) edits.name = name.value.trim() || null

        store.applyEdits(edits)
        close()
    } catch {
        saving.value = false
    }
}

onMounted(() => {
    // capture runs before the app's global shortcuts, which close any modal on Esc
    window.addEventListener('keydown', onKeydown, true)
    creating.value ? nameInput.value?.focus() : dialog.value?.focus()
})

onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown, true))
</script>

<style lang="scss">
.edit-artist-dialog {
    outline: none;

    svg {
        fill: none;
        stroke: currentColor;
        stroke-width: 1.5;
        stroke-linecap: round;
        stroke-linejoin: round;
    }

    .ea-placeholder {
        width: 100%;
        height: 100%;
        display: grid;
        place-items: center;
        background: linear-gradient(135deg, $gray4, $gray);
        font-size: 40px;
        font-weight: 700;
        color: $gray2;
    }

    .ea-help {
        font-size: 12px;
        line-height: 1.45;
        color: $gray1;

        &.tertiary {
            color: $gray2;
        }
    }

    .ea-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
    }

    .ea-members-label {
        display: flex;
        justify-content: space-between;

        span {
            font-weight: 400;
            color: $gray1;
        }
    }

    // members scroll past 4.5 rows, search results past 3.5; a row is 49px
    .ea-members {
        max-height: 221px;
        overflow-y: auto;
        // a visible scrollbar narrows the rows only when the list overflows
        @include hideScrollbars;
        border: 1px solid $gray5;
        border-radius: 9px;

        &.ea-results {
            height: 172px;
        }
    }

    .ea-member,
    .ea-member-search {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        height: auto;
        padding: 8px 10px 8px 12px;
        border-bottom: 1px solid $gray5;
        background: transparent;
        color: inherit;
        font-size: 14px;

        &:last-child {
            border-bottom: none;
        }
    }

    .ea-results-empty {
        height: 100%;
        display: grid;
        place-items: center;
        font-size: 13px;
        color: $gray2;
    }

    .m-btn.ea-add {
        padding: 5px 12px;
    }

    .ea-avatar {
        width: 32px;
        height: 32px;
        flex-shrink: 0;
        border-radius: 50%;
        object-fit: cover;
        font-size: 12px;
    }

    .ea-member-name {
        flex: 1;
        min-width: 0;
        font-weight: 600;
        text-align: left;
    }

    .ea-member-count {
        font-size: 12px;
        color: $gray1;
    }

    .ea-member-search {
        border: 1px solid $gray5 !important;
        border-radius: 9px;
        color: $gray1;

        svg {
            width: 16px;
            height: 16px;
            margin: 0 8px;
            flex-shrink: 0;
        }

        input {
            flex: 1;
            min-width: 0;
            padding: 6px 0;
            border: none;
            outline: none;
            background: transparent;
            color: $white;
            font-size: 14px;
        }
    }
}
</style>
