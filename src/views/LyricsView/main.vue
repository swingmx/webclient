<template>
    <div
        v-if="queue.currenttrack && lyrics.lyrics.length"
        id="lyricscontent"
        @wheel.passive="onScroll"
        @touchmove.passive="onScroll"
    >
        <LyricsHead />
        <div id="scrollbale">
            <div v-if="lyrics.lyrics.length && lyrics.synced" id="np-lyrics-synced">
                <div id="lyricsline--1"></div>
                <div
                    v-for="(line, index) in lyrics.lyrics"
                    :id="`lyricsline-${index}`"
                    :key="line.time"
                    class="line"
                    :class="{
                        currentLine: index == lyrics.currentLine,
                        wbw: wordByWord && line.words,
                        seenLine: index < lyrics.currentLine,
                        opacity_25: index <= lyrics.currentLine - 3,
                        opacity_5: index == lyrics.currentLine - 2,
                        opacity_75: index == lyrics.currentLine - 1,
                        'line-spacer': line.text.trim() === '',
                        'line-space-large': line.text.trim() === '' && (lyrics.lyrics[index + 1]?.time || line.time) - line.time > 10_000,
                    }"
                    @click="queue.seek(line.time / 1000)"
                >
                    <template v-if="wordByWord && line.words">
                        <template v-for="(word, i) in line.words" :key="i"
                            ><span class="word" @click.stop="queue.seek(word.time / 1000)">{{ word.text.trimEnd() }}</span
                            >{{ word.text.slice(word.text.trimEnd().length) }}</template
                        >
                    </template>
                    <template v-else>{{ line.text }}</template>
                </div>
                <div v-if="lyrics.copyright && lyrics.lyrics" class="copyright">
                    {{ lyrics.copyright }}
                </div>
                <div class="spacer"></div>
            </div>
            <div v-if="!lyrics.synced" class="unsynced">
                <div id="lyricsline--1"></div>
                <div v-for="(line, index) in lyrics.lyrics" :key="index" class="line">
                    {{ line }}
                </div>
                <div class="spacer"></div>
            </div>
        </div>
    </div>
    <div v-if="!lyrics.lyrics || lyrics.lyrics.length == 0" class="nolyrics">
        <LyricsHead />
        <div>{{ $t('Views.LyricView.NoLyricsFoundFirst') }}</div>
        <div>{{ $t('Views.LyricView.NoLyricsFoundSecond') }}</div>
        <!-- <div class="trackinfo">
          {{ queue.currenttrack.title }}
        </div> -->
        <PluginFind v-if="settings.use_lyrics_plugin" />
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'

import useLyrics from '@/stores/lyrics'
import useQueue from '@/stores/queue'
import useSettings from '@/stores/settings'
import useColor from '@/stores/colors'
import { currentAudioTimeMs } from '@/stores/player'

import LyricsHead from './Head.vue'
import PluginFind from './Plugins/Find.vue'
import { getBackgroundColor, getShift } from '@/utils/colortools/shift'
import { cancelLineAnimation } from '@/utils/lyrics/flipScroll'
import { smoothClock, wordFill } from '@/utils/lyrics/karaoke'

const queue = useQueue()
const colors = useColor()
const lyrics = useLyrics()
const settings = useSettings()

const textColor = computed(() => {
    return getBackgroundColor(colors.darkVibrant)
})

const seenLineColor = computed(() => {
    return getShift(textColor.value, [30, -70])
})

const nextLineColor = computed(() => {
    return getShift(textColor.value, [10, -25])
})

const onScroll = (e: Event) => {
    // hand scrolling back to the user with no transforms in flight
    cancelLineAnimation()
    lyrics.setUserScrolled(true)
}

function fetchLyrics() {
    lyrics.getLyrics()
}

// Word-by-word lyrics look and move exactly like line-synced ones. The only addition is the
// fill of the current line's words, drawn from the audio time on every frame.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const wordByWord = computed(() => settings.prefer_wbw_lyrics && !reducedMotion)

// words light up slightly before they are sung
const WORD_LEAD_MS = 100

let frameId = 0
const clock = smoothClock()
const drawnFill = new WeakMap<HTMLElement, string>()

function drawFrame() {
    frameId = requestAnimationFrame(drawFrame)

    const now = clock(currentAudioTimeMs.value, performance.now(), queue.playing)

    const line = lyrics.lyrics[lyrics.currentLine]
    const words = line?.words
    if (!wordByWord.value || !words) return

    const t = (now + WORD_LEAD_MS) / 1000
    const nextLine = lyrics.lyrics[lyrics.currentLine + 1]?.time ?? Infinity

    document.querySelectorAll<HTMLElement>('#np-lyrics-synced .currentLine .word').forEach((el, i) => {
        const word = words[i]
        if (!word) return

        // a word fills until the next one starts, so the sweep never pauses mid-line
        const fillEnd = words[i + 1]?.time ?? line.end ?? Math.min(nextLine, word.time + 1000)
        const fill = wordFill(t, word.time / 1000, fillEnd / 1000)

        if (drawnFill.get(el) === fill) return
        drawnFill.set(el, fill)
        el.style.backgroundImage = fill
    })
}

onMounted(() => {
    drawFrame()

    if (!queue.currenttrack) return
    fetchLyrics()
    lyrics.scrollToCurrentLine()
})

onBeforeUnmount(() => cancelAnimationFrame(frameId))
</script>

<style lang="scss">
#lyricscontent,
.nolyrics {
    font-weight: 700;
    font-size: 3rem;
}

#lyricscontent {
    padding: 0 2rem;
    position: inherit;
    overflow: scroll;
    scroll-margin-top: 15rem;
    overflow: hidden;
    height: 100%;
    text-wrap: balance;

    .lyricsinfo {
        width: min(100%, 54rem);
        margin: 0 auto;
    }

    #scrollbale {
        overflow: auto;
        // margin: 0 auto;
        // in case the scrollbar is visible, move it to the far right
        margin-right: -2rem;
        padding-right: 2rem;
        // #lyricsline--1 keeps the first line mostly clear of the fade
        mask-image: linear-gradient(to bottom, transparent, #000 4rem);
        @include hideScrollbars;
    }

    @include allPhones {
        font-size: 2rem !important;
        padding: 0 1.5rem;
    }

    display: grid;
    grid-template-rows: max-content 1fr;

    #np-lyrics-synced,
    .unsynced {
        height: 100%;
        max-width: 54rem;
        padding-bottom: 6rem;
        margin: 0 auto;
    }

    // outside #scrollbale, whose mask would clip it
    &::after {
        content: '';
        position: absolute;
        bottom: 0;
        left: 0;
        width: 100%;
        height: 6rem;
        background: linear-gradient(to top, #000, transparent);
        // lines under the fade stay clickable
        pointer-events: none;
    }

    #lyricsline--1 {
        height: 3rem;
    }

    .line {
        margin-top: .75rem;
        color: rgba(255, 255, 255, 0.314);
        cursor: pointer;
        opacity: 1;
        transition:
            opacity 2s ease-in-out,
            color 750ms cubic-bezier(0.3, 0, 0.15, 1);

        // a line with word timings highlights the word under the pointer instead: that is what a click seeks to
        &:not(.wbw):hover,
        &.wbw:not(.currentLine) .word:hover {
            color: white;
        }

        &:not(.flip-animating):hover {
            transition-duration: 2s, 200ms;
        }
    }

    .line.flip-animating,
    .copyright.flip-animating {
        // duration must match DURATION_MS in utils/lyrics/flipScroll.ts
        transition:
            opacity 2s ease-in-out,
            color 750ms cubic-bezier(0.3, 0, 0.15, 1),
            transform 750ms cubic-bezier(0.3, 0, 0.15, 1);
        transition-delay: 0s, 0s, var(--flip-delay, 0s);
    }

    .currentLine {
        color: white !important;
    }

    // a line that is no longer current keeps the last fill drawn on its words
    .line:not(.currentLine) .word {
        background-image: none !important;
    }

    .currentLine .word {
        color: transparent;
        // unlit words look like an upcoming line
        background-image: linear-gradient(rgba(255, 255, 255, 0.314), rgba(255, 255, 255, 0.314));
        background-clip: text;
        -webkit-background-clip: text;
    }

    .seenLine {
        color: rgba(255, 255, 255, 0.822);
    }

    #lyricsline-0 {
        margin-top: 0;
    }

    .opacity_75 {
        opacity: 0.45;
    }

    .opacity_5 {
        opacity: 0.35;
    }

    .opacity_25 {
        opacity: 0.25;
    }

    .line-spacer {
        height: $small;
    }

    .line-space-large {
        height: 2rem !important;
    }

    .copyright {
        font-size: 12px;
        opacity: 0.65;
        text-transform: uppercase;
    }

    .spacer {
        height: 40%;
    }
}

.nolyrics {
    color: rgba(255, 255, 255, 0.521);
    z-index: 10;
    position: inherit;
    height: 100%;
    padding: 0 2rem;
    display: grid;
    place-content: center;

    @include allPhones {
        font-size: 1.75rem;
    }

    button {
        width: fit-content;
    }

    .trackinfo {
        font-size: 1rem;
        opacity: 0.7;
        margin-top: 1rem;
        font-weight: normal;
    }
}
</style>
