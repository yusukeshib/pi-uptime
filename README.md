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
  short hidden note such as

  ```
  [now: 2026-12-16 20:25 -05:00 (Wed, America/New_York); pi uptime 1h 05m]
  ```

  at most once an hour, at the first chance after that:

  - with a run started by a prompt;
  - during a run, when a tool call starts.

  The note is a hidden message of its own; text you type is never changed.
  It never goes into the system prompt, so the cached prompt prefix stays
  stable. During a run the note is sent only when a tool call starts: a
  model call follows anyway, while a note queued at the end of a run (or
  next to a typed steering message, with one-at-a-time delivery) would get
  a model call of its own. This works in every mode, RPC and print included.

## Development

```sh
npm install
npm run check   # tsc --noEmit && bun test
```

## License

MIT
