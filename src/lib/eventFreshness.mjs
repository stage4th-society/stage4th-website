/**
 * The site is fully prerendered, so "has this date passed?" freezes at build
 * time — which is how a finished performance stayed on the homepage for two
 * months. These helpers run twice: once during the build, and again in the
 * browser, so a page served from cache since before a performance still tells
 * the truth.
 */

/**
 * Today's date in the theatre's own timezone, as `YYYY-MM-DD`.
 *
 * The viewer's clock is not the right reference — a Sunday matinee in
 * Vancouver is not over because it is already Monday in Shanghai.
 *
 * Put together from parts, because the order in which a locale prints a date
 * is up to the browser, and the wrong order would misjudge every show.
 *
 * @param {Date} [now]
 * @returns {string}
 */
export function vancouverToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Vancouver",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type) => parts.find((p) => p.type === type).value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/**
 * ISO-8601 dates sort correctly as plain strings, so a full datetime is
 * truncated to its date part rather than parsed — no timezone arithmetic, no
 * Date object. A date counts as past only once it is *over*: a performance
 * later today has not passed.
 *
 * @param {string | undefined} dateish `YYYY-MM-DD` or a full ISO datetime
 * @param {string} today `YYYY-MM-DD`
 * @returns {boolean}
 */
export function isPastDate(dateish, today) {
  if (typeof dateish !== "string" || dateish.length < 10) return false;
  return dateish.slice(0, 10) < today;
}

/**
 * The showtimes an audience can still attend. Past dates are dropped rather
 * than struck through: the homepage block is a call to action, and a crossed-out
 * date reads as a cancellation.
 *
 * @template {{ date: string }} T
 * @param {T[] | undefined} showtimes
 * @param {string} today `YYYY-MM-DD`
 * @returns {T[]}
 */
export function remainingShowtimes(showtimes, today) {
  return (showtimes ?? []).filter((s) => !isPastDate(s.date, today));
}

/**
 * The last day of a run: the latest date its file mentions. Not just endDate,
 * because a forgotten endDate would end the run after its first performance.
 *
 * @param {{ startDate: string, endDate?: string, showtimes?: { date: string }[] }} event
 * @returns {string} `YYYY-MM-DD`
 */
export function lastDate({ startDate, endDate = startDate, showtimes = [] }) {
  return [startDate, endDate, ...showtimes.map((s) => s.date)]
    .map((date) => date.slice(0, 10))
    .sort()
    .at(-1);
}

/**
 * What an event's status means today. Nobody has to edit the file when a run
 * ends: once its last date is over, "upcoming" and "active" read as "past".
 *
 * @template {string} S
 * @param {{ status: S, startDate: string, endDate?: string, showtimes?: { date: string }[] }} event
 * @param {string} today `YYYY-MM-DD`
 * @returns {S | "past"}
 */
export function statusToday(event, today) {
  const announced = event.status === "upcoming" || event.status === "active";
  return announced && isPastDate(lastDate(event), today) ? "past" : event.status;
}

/**
 * Announced shows that are not over yet, soonest first. Empty between seasons.
 *
 * @template {{ data: { status: string, startDate: string, endDate?: string, showtimes?: { date: string }[] } }} T
 * @param {T[]} events
 * @param {string} today `YYYY-MM-DD`
 * @returns {T[]}
 */
export function upcomingEvents(events, today) {
  return events
    .filter((e) => ["upcoming", "active"].includes(statusToday(e.data, today)))
    // Compared as strings: Date.parse reads a date without a time as midnight
    // UTC, which puts it before a show on the previous evening in Vancouver.
    .sort((a, b) => a.data.startDate.localeCompare(b.data.startDate));
}

/**
 * Which announced shows the homepage features: the soonest one that is not
 * over, and any that begins before that one ends. Later shows wait, so a whole
 * season can be announced at once, yet no show is missing while it is on.
 *
 * @template {{ from: string, until: string }} T
 * @param {T[]} shows soonest first, with dates as `YYYY-MM-DD`
 * @param {string} today `YYYY-MM-DD`
 * @returns {T[]}
 */
export function featuredShows(shows, today) {
  const current = shows.filter((show) => !isPastDate(show.until, today));
  return current.filter((show) => show.from <= current[0].until);
}
