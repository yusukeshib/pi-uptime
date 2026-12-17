/**
 * Shows the pi process uptime below the editor and tells the agent the
 * current time.
 *
 * The agent gets a short time note, never in the system prompt, so the cached
 * prompt prefix stays stable. A note goes out at most once per
 * NOTE_INTERVAL_MS, at the first chance after that:
 * - with a run started by a prompt, as a hidden message;
 * - during a run, as a hidden steering message when a tool call starts (a
 *   model call follows anyway, so no extra turn).
 * Typed text itself is never changed.
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { formatUptime, timeNote } from "./time.ts";

const NOTE_INTERVAL_MS = 60 * 60 * 1000;
const NOTE_TYPE = "pi-uptime";
const WIDGET_KEY = "pi-uptime";

export default function uptimeExtension(pi: ExtensionAPI) {
	let timer: ReturnType<typeof setInterval> | undefined;
	let lastNoteAt = 0;

	const due = () => lastNoteAt === 0 || Date.now() - lastNoteAt >= NOTE_INTERVAL_MS;

	const note = () => {
		lastNoteAt = Date.now();
		return timeNote(new Date(), process.uptime());
	};

	const stop = () => {
		clearInterval(timer);
		timer = undefined;
	};

	pi.on("session_start", (_event, ctx) => {
		stop();
		lastNoteAt = 0;
		if (!ctx.hasUI) return;

		let lastMinute = -1;
		const update = () => {
			const minutes = Math.floor(process.uptime() / 60);
			if (minutes === lastMinute) return;
			lastMinute = minutes;
			ctx.ui.setWidget(WIDGET_KEY, [`Uptime: ${formatUptime(process.uptime())}`], { placement: "belowEditor" });
		};

		update();
		timer = setInterval(update, 1_000);
		timer.unref();
	});

	pi.on("before_agent_start", (event) => {
		if (event.messageType !== "user" || !due()) return;
		return { message: { customType: NOTE_TYPE, content: note(), display: false } };
	});

	// Steering at the end of a run would start a turn of its own, and a note
	// next to a typed steering message would queue as a message of its own
	// (a model call of its own with one-at-a-time delivery), so during a run a
	// note goes only when a tool call starts.
	pi.on("tool_execution_start", () => {
		if (!due()) return;
		pi.sendMessage({ customType: NOTE_TYPE, content: note(), display: false }, { deliverAs: "steer" });
	});

	pi.on("session_shutdown", stop);
}
