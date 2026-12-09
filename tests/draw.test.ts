import { describe, it, expect } from "vitest";
import { drawWinners, getUnpickedParticipants } from "../src/session/draw";
import type { Session } from "../src/session/types";

function makeSession(participantIds: string[], pickedUserIds: string[] = []): Session {
  const participants = Object.fromEntries(
    participantIds.map((id) => [
      id,
      { userId: id, displayName: `name-${id}`, joinedAt: "2026-01-01T00:00:00.000Z" },
    ]),
  );
  return {
    guildId: "guild-1",
    channelId: "channel-1",
    creatorId: "creator",
    createdAt: "2026-01-01T00:00:00.000Z",
    participants,
    pickedUserIds,
  };
}

describe("getUnpickedParticipants", () => {
  it("returns participants that have not been picked yet", () => {
    const session = makeSession(["a", "b", "c"], ["b"]);
    const ids = getUnpickedParticipants(session).map((p) => p.userId);
    expect(ids.sort()).toEqual(["a", "c"]);
  });

  it("returns an empty array when everyone has been picked", () => {
    const session = makeSession(["a"], ["a"]);
    expect(getUnpickedParticipants(session)).toEqual([]);
  });
});

describe("drawWinners", () => {
  it("picks `count` distinct winners only from unpicked participants", () => {
    const session = makeSession(["a", "b", "c", "d"], ["a"]);
    for (let i = 0; i < 20; i++) {
      const result = drawWinners(session, 2);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const ids = result.winners.map((p) => p.userId);
      expect(new Set(ids).size).toBe(2);
      expect(ids).not.toContain("a");
    }
  });

  it("fails with all-picked when no unpicked participant remains", () => {
    const session = makeSession(["a", "b"], ["a", "b"]);
    expect(drawWinners(session, 1)).toEqual({ ok: false, reason: "all-picked" });
  });

  it("fails with all-picked when there are no participants at all", () => {
    expect(drawWinners(makeSession([]), 1)).toEqual({ ok: false, reason: "all-picked" });
  });

  it("fails with count-too-large and reports the remaining count", () => {
    const session = makeSession(["a", "b", "c"], ["a"]);
    expect(drawWinners(session, 3)).toEqual({
      ok: false,
      reason: "count-too-large",
      remaining: 2,
    });
  });

  it("allows picking exactly all remaining participants", () => {
    const session = makeSession(["a", "b"]);
    const result = drawWinners(session, 2);
    expect(result.ok).toBe(true);
  });
});
