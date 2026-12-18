/** Formatting of the uptime and the current time. */

/** `1h 05m`, `2d 3h 00m`. */
export function formatUptime(seconds: number): string {
	const minutes = Math.floor(Math.max(0, seconds) / 60);
	const totalHours = Math.floor(minutes / 60);
	const days = Math.floor(totalHours / 24);
	const hours = totalHours % 24;
	const remainder = String(minutes % 60).padStart(2, "0");
	return `${days ? `${days}d ` : ""}${hours}h ${remainder}m`;
}

/** `2026-12-16 20:25 -05:00 (Wed, America/New_York)` in local time. */
export function formatNow(
	date: Date = new Date(),
	zone: string = Intl.DateTimeFormat().resolvedOptions().timeZone,
): string {
	const pad = (n: number) => String(n).padStart(2, "0");
	const offset = -date.getTimezoneOffset();
	const sign = offset >= 0 ? "+" : "-";
	const abs = Math.abs(offset);
	const weekday = date.toLocaleDateString("en-US", { weekday: "short" });
	return (
		`${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
		`${pad(date.getHours())}:${pad(date.getMinutes())} ` +
		`${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)} (${weekday}, ${zone})`
	);
}

/** The note the agent reads, e.g. `[now: 2026-12-16 20:25 -05:00 (Wed, America/New_York)]`. */
export function timeNote(date: Date, zone?: string): string {
	return `[now: ${formatNow(date, zone)}]`;
}

/** The transcript line after a settled run, e.g. `[stopped: 2026-12-16 20:25 -05:00 (Wed, America/New_York)]`. */
export function stoppedNote(date: Date, aborted: boolean, zone?: string): string {
	return `[${aborted ? "aborted" : "stopped"}: ${formatNow(date, zone)}]`;
}
