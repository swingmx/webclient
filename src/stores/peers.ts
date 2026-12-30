import axios from 'axios'
import { defineStore } from 'pinia'

import { Track } from '@/interfaces'

export default defineStore('peers', {
    state: () => ({
        status: {} as Record<string, { name: string; available: boolean }>,
    }),
    actions: {
        async load() {
            // INFO: a server without the feature answers 404 or 403: nothing is linked
            this.status = await axios
                .get('/pairing/status', { withCredentials: true })
                .then(res => res.data)
                .catch(() => ({}))
        },
        unavailable(track?: Track) {
            return !!track?.peer && this.status[track.peer]?.available === false
        },
    },
})
