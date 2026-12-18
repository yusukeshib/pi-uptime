# pi-uptime

A [pi](https://github.com/earendil-works/pi) extension that shows how long the
pi process has been running and tells the agent the current time.

## Install

```sh
pi install npm:@yusukeshib/pi-uptime
```

## What it adds

- **Uptime widget.** Below the editor: `Uptime: 1h 05m`. Interactive sessions
  only.
- **Current time for the agent.** Models do not know the time. The agent gets a
  short note such as

  ```
  [now: 2026-12-16 20:25 -05:00 (Wed, America/New_York)]
  ```

  at most once every 10 minutes, at the first chance after that:

  - when a run starts, whatever started it: a prompt, or a message that
    wakes an idle agent (such as a background job's exit notice);
  - during a run, after a turn with tool results, so the agent sees time
    spent in tools, long waits included.

  After compaction the next chance sends a note again. The note is a
  message of its own, shown in the transcript as one dim line; text you type is never changed. It never goes into
  the system prompt, so the cached prompt prefix stays stable. It never
  causes a model call of its own: during a run it is added only when tool
  results bring the next model call anyway. This works in every mode, RPC
  and print included.
- **Stop time in the transcript.** When the agent settles (Pi will not
  continue on its own), one dim line is added after the last output:

  ```
  [stopped: 2026-12-16 20:25 -05:00 (Wed, America/New_York)]
  ```

  or `[aborted: ...]` after Escape. Coming back to a session later, you see
  when it stopped. It is a displayed custom message, so every client shows
  it (Pi's terminal interface, and RPC clients such as babysit-app), and it
  is kept in the session file, so it shows again when the session is
  reopened. It never starts a run; the model sees it with the next prompt.

## Development

```sh
npm install
npm run check   # tsc --noEmit && bun test
```

## License

MIT
