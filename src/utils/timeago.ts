import TimeAgo from 'javascript-time-ago'
import en from 'javascript-time-ago/locale/en'

TimeAgo.addLocale(en)

// the short English labels have no plural: "8 hr. ago" reads as "8 hrs. ago"
export const timeAgo = (seconds: number) =>
    new TimeAgo(navigator.language)
        .format(new Date(seconds * 1000), { labels: 'short' })
        .replace(/^(\d+) (sec|min|hr|wk|mo|yr)\./, (text, n, unit) => (n === '1' ? text : `${n} ${unit}s.`))
