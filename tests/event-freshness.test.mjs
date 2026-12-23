import assert from "node:assert/strict";
import test from "node:test";

import {
  featuredShows,
  isPastDate,
  lastDate,
  remainingShowtimes,
  statusToday,
  upcomingEvents,
  vancouverToday,
} from "../src/lib/eventFreshness.mjs";

test("vancouverToday reports the theatre's date, not UTC's", () => {
  // 05:00Z is 22:00 the previous evening in Vancouver — still show night.
  assert.equal(vancouverToday(new Date("2026-09-10T05:00:00Z")), "2026-09-09");
  assert.equal(vancouverToday(new Date("2026-09-10T08:00:00Z")), "2026-09-10");
});

test("a date is past only once it is over", () => {
  assert.equal(isPastDate("2026-09-05", "2026-09-09"), true);
  assert.equal(isPastDate("2026-09-20", "2026-09-09"), false);
  // A performance later today has not passed.
  assert.equal(isPastDate("2026-09-09", "2026-09-09"), false);
});

test("a full datetime is compared by its date part", () => {
  assert.equal(isPastDate("2026-04-26T19:00:00-07:00", "2026-09-09"), true);
  assert.equal(isPastDate("2026-09-20T15:30:00-07:00", "2026-09-09"), false);
});

test("missing or malformed dates are never treated as past", () => {
  assert.equal(isPastDate(undefined, "2026-09-09"), false);
  assert.equal(isPastDate("", "2026-09-09"), false);
  assert.equal(isPastDate("2026-09", "2026-09-09"), false);
});

test("remainingShowtimes keeps today and the future, in order", () => {
  const showtimes = [
    { date: "2026-09-05", zh: "五号" },
    { date: "2026-09-09", zh: "今天" },
    { date: "2026-09-20", zh: "二十号" },
  ];
  assert.deepEqual(
    remainingShowtimes(showtimes, "2026-09-09").map((s) => s.date),
    ["2026-09-09", "2026-09-20"],
  );
  assert.deepEqual(remainingShowtimes(undefined, "2026-09-09"), []);
});

test("lastDate is the latest date an event mentions", () => {
  assert.equal(lastDate({ startDate: "2026-04-26T19:00:00-07:00" }), "2026-04-26");
  assert.equal(lastDate({ startDate: "2026-07-04", endDate: "2026-07-11" }), "2026-07-11");
  // With endDate forgotten, the run must not end after its first performance.
  const showtimes = [{ date: "2026-12-05" }, { date: "2026-12-13" }];
  assert.equal(lastDate({ startDate: "2026-12-05T15:30:00-08:00", showtimes }), "2026-12-13");
});

test("an event nobody marked as past reads as past the day after its last date", () => {
  const show = { status: "upcoming", startDate: "2026-12-05", endDate: "2026-12-13" };
  assert.equal(statusToday(show, "2026-12-04"), "upcoming");
  assert.equal(statusToday(show, "2026-12-13"), "upcoming");
  assert.equal(statusToday(show, "2026-12-14"), "past");
  assert.equal(statusToday({ ...show, status: "active" }, "2026-12-13"), "active");
  assert.equal(statusToday({ ...show, status: "active" }, "2026-12-14"), "past");
});

test("upcoming events come soonest first, whether or not a date carries a time", () => {
  const event = (status, startDate, endDate) => ({ data: { status, startDate, endDate } });
  const evening = event("upcoming", "2026-06-01T19:30:00-07:00", "2026-06-10");
  const nextDay = event("active", "2026-06-02", "2026-06-02");
  const over = event("active", "2026-05-01", "2026-05-02");
  const cancelled = event("cancelled", "2026-06-03", "2026-06-03");
  assert.deepEqual(upcomingEvents([nextDay, cancelled, evening, over], "2026-06-01"), [evening, nextDay]);
});

test("the homepage features the next show and any show that overlaps it", () => {
  const paw = { from: "2026-12-05", until: "2026-12-13" };
  const meetup = { from: "2026-12-09", until: "2026-12-09" };
  const spring = { from: "2027-02-12", until: "2027-02-20" };
  const shows = [paw, meetup, spring];
  assert.deepEqual(featuredShows(shows, "2026-12-01"), [paw, meetup]);
  assert.deepEqual(featuredShows(shows, "2026-12-10"), [paw]);
  assert.deepEqual(featuredShows(shows, "2026-12-14"), [spring]);
  assert.deepEqual(featuredShows(shows, "2027-02-21"), []);
});

test("a status set by hand to cancelled or past stays as written", () => {
  const show = { startDate: "2026-12-05", endDate: "2026-12-13" };
  assert.equal(statusToday({ ...show, status: "cancelled" }, "2026-12-14"), "cancelled");
  assert.equal(statusToday({ ...show, status: "past" }, "2026-12-01"), "past");
});
