import test from "node:test";
import assert from "node:assert/strict";
import {
  audienceRecipients,
  buildReminderHtml,
  fillPlaceholders,
} from "../lib/reminder-email.js";

const regs = [
  { id: "1", full_name: "Ada", email: "ADA@example.com", reg_code: "MOV-1", member_type: "community", checked_in: true },
  { id: "2", full_name: "Ada Again", email: "ada@example.com", reg_code: "MOV-2", member_type: "community", checked_in: false },
  { id: "3", full_name: "Guest", email: "guest@example.com", reg_code: "MOV-3", member_type: "outsider", checked_in: false },
  { id: "4", full_name: "Bad", email: "not-an-email", reg_code: "MOV-4", member_type: "outsider", checked_in: false },
];

test("audience selection removes duplicates and bad emails", () => {
  assert.deepEqual(audienceRecipients(regs, "all").map((r) => r.id), ["1", "3"]);
  assert.deepEqual(audienceRecipients(regs, "community").map((r) => r.id), ["1"]);
  assert.deepEqual(audienceRecipients(regs, "selected", ["3", "4"]).map((r) => r.id), ["3"]);
  assert.deepEqual(audienceRecipients(regs, "not_checked_in").map((r) => r.id), ["2", "3"]);
});

test("placeholders use the person and event settings", () => {
  const text = fillPlaceholders(
    "Hi {first_name}, {event} is {date} at {venue}. Code {code}",
    { ...regs[0], full_name: "Ada Lovelace" },
    { event_name: "Award Night", event_date: "20 Dec", venue: "Lagos" }
  );
  assert.equal(text, "Hi Ada, Award Night is 20 Dec at Lagos. Code MOV-1");
});

test("email HTML escapes the message and image is optional", () => {
  const settings = { event_name: "Award <Night>", event_date: "20 Dec", event_time: "6 PM", venue: "Lagos" };
  const withoutImage = buildReminderHtml({
    message: "Hi {first_name}\n\n<script>alert(1)</script>",
    imageUrl: null,
    person: regs[0],
    settings,
  });
  assert.match(withoutImage, /Hi Ada/);
  assert.match(withoutImage, /&lt;script&gt;/);
  assert.doesNotMatch(withoutImage, /<img/);

  const withImage = buildReminderHtml({
    message: "See you there",
    imageUrl: "https://example.com/flyer.jpg",
    person: regs[0],
    settings,
  });
  assert.match(withImage, /<img src="https:\/\/example\.com\/flyer\.jpg"/);
});
