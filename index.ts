/**
 * Shows the pi process uptime below the editor and tells the agent the
 * current time.
 *
 * The agent gets a short time note, never in the system prompt, so the cached
 * prompt prefix stays stable:
 * - with each run started by a prompt, as a hidden message;
 * - during a run, as a hidden steering message when a tool call starts (a
 *   model call follows anyway, so no extra turn): at most once per
 *   NOTE_INTERVAL_MS since the last note, and at the first tool call after a
 *   steering or follow-up message typed while it works. Typed text itself is
 *   never changed.
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { formatUptime, timeNote } from "./time.ts";

const NOTE_INTERVAL_MS = 30 * 60 * 1000;
const NOTE_TYPE = "pi-uptime";
const WIDGET_KEY = "pi-uptime";

export default function uptimeExtension(pi: ExtensionAPI) {
	let timer: ReturnType<typeof setInterval> | undefined;
	let lastNoteAt = 0;
	let noteDue = false;

	const note = () => {
		lastNoteAt = Date.now();
		noteDue = false;
		return timeNote(new Date(), process.uptime());
	};

	const stop = () => {
		clearInterval(timer);
		timer = undefined;
	};

	pi.on("session_start", (_event, ctx) => {
		stop();
		lastNoteAt = 0;
		noteDue = false;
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

	// Steering and follow-up messages do not start a run, so no note comes
	// with them; the next tool call brings one. The typed text is never
	// changed. A note sent now would queue as a message of its own, which
	// one-at-a-time delivery gives a model call of its own. Commands and
	// extension messages are left alone.
	pi.on("input", (event) => {
		if (event.streamingBehavior && event.source !== "extension" && !event.text.startsWith("/")) {
			noteDue = true;
		}
		return { action: "continue" };
	});

	// Steering at the end of a run would start a turn of its own, so only
	// send a note during a run when a tool call starts.
	pi.on("tool_execution_start", () => {
		if (lastNoteAt === 0) return;
		if (!noteDue && Date.now() - lastNoteAt < NOTE_INTERVAL_MS) return;
		pi.sendMessage({ customType: NOTE_TYPE, content: note(), display: false }, { deliverAs: "steer" });
	});

	pi.on("session_shutdown", stop);
}
