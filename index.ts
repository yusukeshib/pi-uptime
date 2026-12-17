/**
 * Shows the pi process uptime below the editor and tells the agent the
 * current time.
 *
 * The agent gets a short time note, never in the system prompt, so the cached
 * prompt prefix stays stable:
 * - with each run started by a prompt, as a hidden message;
 * - prefixed to steering and follow-up messages typed while it works;
 * - during a long run, at most once per NOTE_INTERVAL_MS since the last note,
 *   when a tool call starts (a model call follows anyway, so no extra turn).
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { formatUptime, timeNote } from "./time.ts";

const NOTE_INTERVAL_MS = 30 * 60 * 1000;
const NOTE_TYPE = "pi-uptime";
const WIDGET_KEY = "pi-uptime";

export default function uptimeExtension(pi: ExtensionAPI) {
	let timer: ReturnType<typeof setInterval> | undefined;
	let lastNoteAt = 0;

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
		if (event.messageType !== "user") return;
		return { message: { customType: NOTE_TYPE, content: note(), display: false } };
	});

	// Steering and follow-up messages do not start a run; prefix the time to
	// the text itself. Commands and extension messages are left alone.
	pi.on("input", (event) => {
		if (!event.streamingBehavior || event.source === "extension") return { action: "continue" };
		if (event.text.startsWith("/")) return { action: "continue" };
		return { action: "transform", text: `${note()}\n${event.text}` };
	});

	// Steering at the end of a run would start a turn of its own, so only
	// send the periodic note when a tool call starts.
	pi.on("tool_execution_start", () => {
		if (lastNoteAt === 0 || Date.now() - lastNoteAt < NOTE_INTERVAL_MS) return;
		pi.sendMessage({ customType: NOTE_TYPE, content: note(), display: false }, { deliverAs: "steer" });
	});

	pi.on("session_shutdown", stop);
}
