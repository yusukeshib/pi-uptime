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

  - with each run started by a prompt;
  - prefixed to steering and follow-up messages typed while it works
    (commands starting with `/` are left alone);
  - during a long run, at most once every 30 minutes, when a tool call starts.

  The note never goes into the system prompt, so the cached prompt prefix
  stays stable. The periodic note is sent only when a tool call starts: a
  model call follows anyway, while steering at the end of a run would start a
  turn of its own. This works in every mode, RPC and print included.

## Development

```sh
npm install
npm run check   # tsc --noEmit && bun test
```

## License

MIT
