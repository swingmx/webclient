import TimeAgo from 'javascript-time-ago'
import en from 'javascript-time-ago/locale/en'

TimeAgo.addLocale(en)

export const timeAgo = (seconds: number) => new TimeAgo(navigator.language).format(new Date(seconds * 1000), { labels: 'short' })
