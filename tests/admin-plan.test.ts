import assert from "node:assert/strict";
import test from "node:test";
import {
  captionWithoutTitle,
  formatPlanDate,
  groupUpcomingByDay,
  markNextRelease,
  mergeUpcomingItems,
  parsePlanJson,
  type AdminPlan,
  type UpcomingBufferPost,
} from "../src/lib/admin/plan.ts";

const samplePlan: AdminPlan = {
  asOf: "2099-01-01",
  releases: [
    { date: "2098-12-01", title: "Old Song", type: "Single" },
    { date: "2099-02-01", title: "Next Song", type: "Single" },
    { date: "2099-03-01", title: "Later Song", type: "Single" },
  ],
  albumTracks: ["Old Song", "Next Song"],
  sections: [{ title: "Notes", items: ["Sample item"] }],
  extraUpcoming: [
    {
      at: "2099-01-10T15:00:00-08:00",
      platform: "youtube",
      title: "Studio short",
      status: "Scheduled in studio",
    },
    {
      at: "2099-01-11T12:00:00-08:00",
      platform: "instagram",
      title: "Sample Story",
      bufferAssetId: "asset-hidden",
    },
    {
      at: "2000-01-01T12:00:00-08:00",
      platform: "youtube",
      title: "Past item",
    },
  ],
  postNotes: {
    "post-story": "Sample Story title",
    "post-reel": "Finish this by hand",
  },
};

test("parses plain and base64 plan JSON", () => {
  const plain = parsePlanJson(JSON.stringify(samplePlan));
  assert.equal(plain.releases.length, 3);
  const encoded = Buffer.from(JSON.stringify(samplePlan)).toString("base64");
  const fromBase64 = parsePlanJson(encoded);
  assert.equal(fromBase64.asOf, "2099-01-01");
});

test("marks released and next releases", () => {
  const marked = markNextRelease(samplePlan.releases, "2099-01-15");
  assert.deepEqual(
    marked.map((release) => release.state),
    ["released", "next", "upcoming"],
  );
});

test("merges upcoming posts, hides matched assets and past items, and labels stories", () => {
  const bufferPosts: UpcomingBufferPost[] = [
    {
      id: "post-story",
      platform: "instagram",
      channelId: "ig",
      caption: "",
      dueAt: "2099-01-12T20:00:00.000Z",
      schedulingType: "notification",
      postType: "story",
      thumbnailUrl: null,
      assetIds: ["asset-hidden"],
    },
    {
      id: "post-reel",
      platform: "tiktok",
      channelId: "tt",
      caption: "Sample reel caption",
      dueAt: "2099-01-09T20:00:00.000Z",
      schedulingType: "automatic",
      postType: "post",
      thumbnailUrl: null,
      assetIds: ["asset-other"],
    },
  ];

  const items = mergeUpcomingItems(bufferPosts, samplePlan, Date.parse("2099-01-01T00:00:00Z"));
  assert.deepEqual(
    items.map((item) => item.title),
    ["Sample reel caption", "Studio short", "Sample Story title"],
  );
  assert.equal(items[2]?.platformLabel, "Instagram Stories");
  assert.equal(items[0]?.note, "Finish this by hand");
  assert.equal(items[1]?.publishMode, "external");
});

test("formats plan dates without shifting the calendar day", () => {
  assert.equal(formatPlanDate("2027-01-15"), "Fri, Jan 15, 2027");
  assert.equal(captionWithoutTitle("First line\nSecond line", "First line"), "Second line");
});

test("groups the same video across platforms on one Pacific day", () => {
  const items = mergeUpcomingItems(
    [
      {
        id: "yt",
        platform: "youtube",
        channelId: "yt",
        caption: "Shared title\nShared body",
        dueAt: "2099-01-09T23:00:00.000Z",
        schedulingType: "automatic",
        postType: "short",
        thumbnailUrl: null,
        assetIds: ["shared-asset"],
      },
      {
        id: "ig",
        platform: "instagram",
        channelId: "ig",
        caption: "Shared title\nDifferent body",
        dueAt: "2099-01-10T00:30:00.000Z",
        schedulingType: "notification",
        postType: "reel",
        thumbnailUrl: null,
        assetIds: ["shared-asset"],
      },
    ],
    samplePlan,
    Date.parse("2099-01-01T00:00:00Z"),
  );
  const days = groupUpcomingByDay(items.filter((item) => item.source === "buffer"));
  assert.equal(days.length, 1);
  assert.equal(days[0]?.groups.length, 1);
  assert.equal(days[0]?.groups[0]?.posts.length, 2);
  assert.equal(days[0]?.groups[0]?.hasReminder, true);
});
