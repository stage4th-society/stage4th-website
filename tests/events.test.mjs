import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { isPastDate, lastDate, vancouverToday } from "../src/lib/eventFreshness.mjs";

const eventsDir = fileURLToPath(new URL("../src/content/events", import.meta.url));

const events = readdirSync(eventsDir)
  .filter((name) => name.endsWith(".md"))
  .map((name) => {
    const body = readFileSync(join(eventsDir, name), "utf8");
    // What follows a key on its line, without quotes or a comment. Undefined if empty.
    const value = (text = "") =>
      (text.match(/^(["'])(.*?)\1/)?.[2] ?? text.replace(/(^|\s)#.*/, "")).trim() || undefined;
    const field = (key) => value(body.match(new RegExp(`^${key}: *(.*)`, "m"))?.[1]);
    const showtimes = [...body.matchAll(/^[ -]*date: *(.*)/gm)].map((m) => ({ date: value(m[1]) }));
    return {
      name,
      field,
      status: field("status"),
      startDate: field("startDate"),
      endDate: field("endDate"),
      showtimes,
    };
  });

// Date.parse alone takes 2026-12-5, which the site cannot compare, and reads
// 2026-11-31 as December 1.
function assertDay(text, label) {
  const exists = /^\d{4}-\d{2}-\d{2}$/.test(text) && new Date(text).toJSON()?.startsWith(text);
  assert.ok(exists, `${label} ${text} is not a real date written as YYYY-MM-DD`);
}

test("event files exist", () => {
  assert.ok(events.length > 0, "no event markdown found");
});

// Every event file so far was created by copying the previous one, which is how
// one of them ended up carrying another show's date, venue, and awards.
test("startDate agrees with the date encoded in the filename", () => {
  for (const { name, startDate } of events) {
    const fromName = name.match(/(\d{4}-\d{2}-\d{2})\.md$/)?.[1];
    assert.ok(fromName, `${name} has no YYYY-MM-DD in its filename`);
    assert.ok(startDate, `${name} has no startDate`);
    assert.ok(
      startDate.startsWith(fromName),
      `${name}: startDate ${startDate} does not start with ${fromName}`,
    );
  }
});

test("startDate and endDate are valid ISO 8601 and ordered", () => {
  for (const { name, startDate, endDate } of events) {
    assertDay(startDate.slice(0, 10), `${name}: startDate`);
    assert.ok(!Number.isNaN(Date.parse(startDate)), `${name}: unparseable startDate ${startDate}`);
    if (endDate) {
      assertDay(endDate.slice(0, 10), `${name}: endDate`);
      assert.ok(!Number.isNaN(Date.parse(endDate)), `${name}: unparseable endDate ${endDate}`);
      assert.ok(
        endDate.slice(0, 10) >= startDate.slice(0, 10),
        `${name}: endDate ${endDate} precedes startDate ${startDate}`,
      );
    }
  }
});

// The homepage renders whichever event is upcoming. Without these fields the
// block silently disappears, which is worse than a failing build.
test("an upcoming event carries the fields the homepage needs", () => {
  for (const { name, field, status, showtimes } of events) {
    if (status !== "upcoming" && status !== "active") continue;

    const missing = ["homeExcerptZh", "homeExcerptEn", "ticketUrl"].filter((key) => !field(key));
    if (showtimes.length === 0) missing.push("showtimes");
    assert.deepEqual(missing, [], `${name} is upcoming but has no ${missing.join(", ")}`);
  }
});

// A new file starts as a copy of an old one, and "past" keeps it off the homepage.
test("an event marked past has no performance still to come", () => {
  for (const event of events) {
    if (event.status !== "past") continue;
    const last = lastDate(event);
    assert.ok(
      isPastDate(last, vancouverToday()),
      `${event.name}: status is past, but the show runs until ${last}. Set it to upcoming; the site switches by itself.`,
    );
  }
});

// These dates decide when the homepage takes a show down. The site copes with
// a forgotten endDate, but search engines would be told the run ends on day one.
test("every showtime falls between startDate and endDate", () => {
  for (const { name, startDate, endDate, showtimes } of events) {
    const first = startDate.slice(0, 10);
    const last = (endDate ?? startDate).slice(0, 10);
    for (const { date } of showtimes) {
      assertDay(date, `${name}: showtime`);
      assert.ok(date >= first, `${name}: showtime ${date} is before startDate ${first}`);
      assert.ok(
        date <= last,
        `${name}: showtime ${date} is after ${endDate ? `endDate ${last}` : "startDate, so add an endDate"}`,
      );
    }
  }
});
