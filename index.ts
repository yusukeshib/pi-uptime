/**
 * Shows the pi process uptime below the editor and tells the agent the
 * current time.
 *
 * The agent gets a short time note, never in the system prompt, so the cached
 * prompt prefix stays stable. The note is shown in the transcript as one dim
 * line, so what the agent was told about the time is visible. A note goes out at most once per
 * NOTE_INTERVAL_MS, at the first chance after that:
 * - when a run starts, whatever started it (a prompt, a steering or follow-up
 *   message that wakes an idle agent, or an extension message);
 * - after a turn with tool results, as an entry before the next model call,
 *   so time spent in tools (long waits included) is seen. No extra model
 *   call is made: tool results bring that call anyway.
 * After compaction the next chance sends a note again, since the summary may
 * have dropped the last one. Typed text itself is never changed.
 *
 * When the agent settles (Pi will not continue on its own), a dim
 * `[stopped: ...]` line is added to the transcript, so a session visited
 * later shows when it stopped. It is a displayed custom message, so every
 * client shows it (an entry would be drawn only by Pi's terminal interface,
 * which runs this renderer). It is sent without `triggerTurn`, so it never
 * starts a run; the model sees it with the next prompt.
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Text } from "@earendil-works/pi-tui";
import { formatUptime, stoppedNote, timeNote } from "./time.ts";

const NOTE_INTERVAL_MS = 10 * 60 * 1000;
const NOTE_TYPE = "pi-uptime";
const WIDGET_KEY = "pi-uptime";
const STOPPED_TYPE = "pi-uptime-stopped";

export default function uptimeExtension(pi: ExtensionAPI) {
	for (const type of [NOTE_TYPE, STOPPED_TYPE]) {
		pi.registerMessageRenderer(type, (message, options, theme) => {
			const text =
				typeof message.content === "string"
					? message.content
					: message.content.map((part) => (part.type === "text" ? part.text : "")).join("");
			return new Text(theme.fg("dim", text), options.outputPad, 0);
		});
	}

	let timer: ReturnType<typeof setInterval> | undefined;
	let lastNoteAt = 0;

	const due = () => lastNoteAt === 0 || Date.now() - lastNoteAt >= NOTE_INTERVAL_MS;

	const note = () => {
		lastNoteAt = Date.now();
		return timeNote(new Date());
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

	pi.on("before_agent_start", () => {
		if (!due()) return;
		return { message: { customType: NOTE_TYPE, content: note(), display: true } };
	});

	// Only after a completed turn with tool results: the next model call
	// follows anyway. A note after a turn without tool results would end up
	// after the final answer, and asking to continue would cost a model call.
	pi.on("turn_end", (event) => {
		if (event.outcome !== "completed" || event.toolResults.length === 0 || !due()) return;
		return {
			entries: [...event.entries, { type: "custom_message", customType: NOTE_TYPE, content: note(), display: true }],
		};
	});

	pi.on("agent_settled", (event) => {
		pi.sendMessage({ customType: STOPPED_TYPE, content: stoppedNote(new Date(), event.aborted), display: true });
	});

	pi.on("session_compact", () => {
		lastNoteAt = 0;
	});

	pi.on("session_shutdown", stop);
}
