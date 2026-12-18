import { expect, test } from "bun:test";
import { formatNow, formatUptime, stoppedNote, timeNote } from "./time.ts";

test("uptime", () => {
	expect(formatUptime(0)).toBe("0h 00m");
	expect(formatUptime(65 * 60 + 59)).toBe("1h 05m");
	expect(formatUptime((2 * 24 + 3) * 3600)).toBe("2d 3h 00m");
	expect(formatUptime(-5)).toBe("0h 00m");
});

test("current time in local time with offset, weekday and zone", () => {
	const date = new Date(2026, 11, 16, 20, 5); // Wed 16 Dec 2026, 20:05 local time.
	expect(formatNow(date, "Test/Zone")).toMatch(/^2026-12-16 20:05 [+-]\d\d:\d\d \(Wed, Test\/Zone\)$/);
});

test("note", () => {
	const date = new Date(2026, 11, 16, 20, 5);
	expect(timeNote(date, "Test/Zone")).toMatch(/^\[now: 2026-12-16 20:05 [+-]\d\d:\d\d \(Wed, Test\/Zone\)\]$/);
});

test("stopped note", () => {
	const date = new Date(2026, 11, 16, 20, 5);
	expect(stoppedNote(date, false, "Test/Zone")).toMatch(/^\[stopped: 2026-12-16 20:05 [+-]\d\d:\d\d \(Wed, Test\/Zone\)\]$/);
	expect(stoppedNote(date, true, "Test/Zone")).toMatch(/^\[aborted: 2026-12-16 20:05 /);
});
