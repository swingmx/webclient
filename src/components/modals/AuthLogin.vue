<template>
    <div v-auto-animate class="loginmodal">
        <div class="head" :class="{ selected }">
            <button
                class="back rounded-sm"
                :title="$t('AuthLogin.BackToSelection')"
                :style="{
                    visibility: shownUsers.length > 1 ? 'visible' : 'hidden',
                }"
                @click="resetSelected"
            >
                <span>back</span> <ArrowSvg />
            </button>
            <Logo />
            <button class="back back2 rounded-sm" :title="$t('AuthLogin.BackToSelection')"><span>{{ $t('AuthLogin.Back') }}</span> <ArrowSvg /></button>
        </div>

        <div class="alcontent">
            <div v-if="!selected" class="helptext">
                <div class="h2">{{ $t('AuthLogin.WelcomeBack') }}</div>
            </div>
            <div v-if="selected" class="selected-user">
                <User
                    :user="selected.username === '' ? { id: 0, username: username, firstname: '' } : selected"
                    :selected="true"
                />
            </div>

            <div v-else v-auto-animate class="userlist">
                <User v-for="user in shownUsers" :key="user.id" :user="user" @click="setUser(user)" />
            </div>
            <form v-if="selected" v-auto-animate class="passinput" @submit.prevent="loginUser">
                <!-- Only show username input if there's no user list -->
                <Input
                    v-if="selected.username === ''"
                    :placeholder="$t('AuthLogin.EnterUsername')"
                    input-id="loginuserinput"
                    @input="(input: string) => username = input"
                />
                <Input
                    type="password"
                    :placeholder="$t('AuthLogin.EnterPassword')"
                    input-id="loginpassinput"
                    @input="(input: string) => password = input"
                />
                <!-- v-if="username.length && password.length" -->
                <button class="submit" :class="{ long: selected.username !== '' }">{{ $t('Common.LogIn') }}</button>
            </form>
        </div>
        <div v-if="guestAllowed" class="guestlink" @click="() => guestLogin()">
            <span>{{ $t('AuthLogin.ContinueAsGuest') }} </span>
        </div>
    </div>
</template>

<script setup lang="ts">
import { Ref, computed, nextTick, onMounted, ref } from 'vue'

import { UserSimplified } from '@/interfaces'
import { getAllUsers } from '@/requests/auth'
import useAuth from '@/stores/auth'

import ArrowSvg from '../../assets/icons/expand.svg'
import Logo from '../Logo.vue'
import Input from '../shared/Input.vue'
import User from '../shared/LoginUserCard.vue'

const auth = useAuth()

const username = ref('')
const password = ref('')

const users: Ref<UserSimplified[]> = ref([])
const shownUsers = computed(() => users.value.filter(user => user.username !== 'guest'))
const selected = ref<UserSimplified | null>(null)

const guestAllowed = computed(() => users.value.some(user => user.username === 'guest'))

async function setUser(user: UserSimplified) {
    selected.value = user
    username.value = user.username

    // if user has no username, focus on username input
    await nextTick()
    if (user.username === '') {
        document.getElementById('loginuserinput')?.focus()
    } else {
        document.getElementById('loginpassinput')?.focus()
    }

    // await nextTick()
    // loginpass.value?.focus()
}

function resetSelected() {
    selected.value = null
}

async function loginUser() {
    if (!password.value) {
        return
    }

    await auth.login(username.value, password.value)
}

async function guestLogin(username: string = 'guest', password: string = 'guest') {
    await auth.login(username, password)
}

onMounted(async () => {
    let res = await getAllUsers()

    // if there are no users, or only the guest user, set the user to empty user
    if (res.users.length === 0 || (res.users.length == 1 && res.users[0].username === 'guest')) {
        setUser({ id: 0, username: '', firstname: '' })
    }

    // if there's only one user, and it's not the guest user, select them
    if (res.users.filter(user => user.username !== 'guest').length === 1) {
        setTimeout(() => {
            setUser(res.users[0])
        }, 250)
    }

    // remove guest user
    // res.users = res.users

    // finally, set the users
    users.value = res.users
})
</script>

<style lang="scss">
.loginmodal {
    height: 35rem;
    display: grid;
    grid-template-rows: max-content 1fr max-content;

    max-height: calc(100vh - 4rem);

    .alcontent {
        padding-bottom: 2rem;
        overflow: auto;
        overflow-x: hidden;
        scrollbar-gutter: stable;
        -webkit-overflow-scrolling: touch;
    }

    .guestlink {
        padding: 1rem;
        width: fit-content;
        margin: 0 auto;
        color: $gray2;
        display: flex;
        text-decoration: underline;

        & > * {
            cursor: pointer;
        }
    }

    .helptext {
        padding: 0 $small;
        text-align: center;
        margin: 1.5rem 0;
        color: $white;

        .h2 {
            font-size: 2rem;
            font-weight: bold;
            margin-top: 0;
        }
    }

    .head {
        text-align: center;
        border-bottom: solid 1px $gray5;
        padding: 1rem;
        user-select: none;

        display: flex;
        justify-content: space-between;
        align-items: center;

        .back {
            background: none;
            transform: rotate(180deg);
            opacity: 0;

            span {
                transform: rotate(180deg);
            }
        }

        .back2 {
            // NOTE: This element is used to center the MUSIX logo
            visibility: hidden;
        }
    }

    .head.selected .back {
        opacity: 1;
        transition: all 0.25s;
    }

    .musix-logo {
        width: max-content;
        padding: $small 2rem;
        background: none;
        border: none;
        pointer-events: none;

        svg {
            width: var(--sidepanel-logo-width);
        }
    }

    .selected-user {
        display: grid;
        place-items: center;
        margin-top: 2rem;
    }

    .userlist {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 1rem;
        padding: 1rem 0;
    }

    form {
        width: 60%;
        margin: 0 auto;
        margin-top: 1rem;
        display: grid;
        align-items: center;

        input {
            font-size: 1rem;
            width: 100%;
            height: 3rem;
            padding: 1rem;
            border: none;
            outline: none;
            background-color: $gray5;
            color: $white;
            text-align: center;
        }

        .submit {
            width: 7rem;
            border-radius: 4rem;
            margin: 0 auto;
            height: 3rem;
            background-color: $darkblue;
            margin-top: 1rem;
            transition: color 0.2s ease-out;

            &:hover {
                color: #ffffff;
            }
        }

        .submit.long {
            width: 100%;
            border-radius: $small;
        }
    }
}
</style>
