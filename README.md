# dsh-opencode-go-status

[![npm](https://img.shields.io/npm/v/dsh-opencode-go-status?style=flat-square)](https://www.npmjs.com/package/dsh-opencode-go-status)
[![license](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

A minimalist, zero-config **OpenCode Go** quota status ring and **Usage** popover for **DeepSeek Harness (DSH)**.

It mounts a subtle circular status ring right next to the composer's permission/review button (`conversation.input.left`), naturally flowing with the button's width and never overlapping the model selector. Click the ring to inspect your remaining **5-hour**, **Weekly**, and **Monthly** limits with live reset countdowns.

![dsh-opencode-go-status preview](https://raw.githubusercontent.com/noire113-dev/dsh-opencode-go-status/main/assets/preview.jpg)

## Features

- **Compact composer ring**: A clean `16px` muted status ring in `conversation.input.left` that flows inline next to the mode/review control without colliding with long labels or the model picker.
- **Click-to-open Usage popover**: Shows `5h limit`, `Weekly limit`, and `Monthly limit` with remaining percentages (`XX% left`), muted color-coded rings (green `>=50%`, amber `25–49%`, coral `<25%`), and reset countdowns (`Resets in Xd Yh`).
- **Zero-config multi-source auth**: Automatically resolves your existing OpenCode credentials on the host side — works out of the box with **OpenCode Console OAuth (`@opencode/console`)**, **OpenCode CLI (`opencode auth login`)**, or **`OPENCODE_GO_API_KEY`**.
- **Privacy-first**: Tokens never leave the DSH host process. The browser only receives percentages and reset timestamps over loopback-checked `/api/dsh-opencode-go-status/*` routes.
- **DSH `0.3.x` ready**: Compatible with DeepSeek Harness `0.3.0-rc.2+` and `0.2.x` without modifying any model routes or agent tools.

## Installation

### Via DeepSeek Harness UI

1. Open **Plugins → Add plugin** in DeepSeek Harness.
2. Enter:
   ```text
   dsh-opencode-go-status
   ```
3. Click **Install** and restart DeepSeek Harness.

### Via CLI

```bash
dsh plugin --profile desktop add dsh-opencode-go-status
```

Or install directly from GitHub:

```bash
dsh plugin --profile desktop add github:noire113-dev/dsh-opencode-go-status
```

## Credential Resolution Order

No extra setup is required if you already signed in to OpenCode. The host plugin checks credentials in this order and automatically falls back on `401`/`403`:

1. DSH credentials service: `OPENCODE_CONSOLE_TOKEN` (live `@opencode/console` session)
2. `~/.local/share/opencode-console/credential.json` (OpenCode Console OAuth)
3. `~/.local/share/opencode/auth.json` (`opencode-go`, `opencode`, or `opencode-zen`)
4. DSH credentials / `~/.dsh/.env`: `OPENCODE_GO_API_KEY` or `OPENCODE_API_KEY`

## Tip: Reasoning Effort & Thinking Compat (`@opencode/console`)

If you connect OpenCode Go to DeepSeek Harness via `@opencode/console`, upstream builds currently omit per-model `reasoningEfforts` (effort picker) and `compat` flags (`allowEmptySignature`, `forceAdaptiveThinking`) until [anomalyco/opencode-console-cli#30](https://github.com/anomalyco/opencode-console-cli/pull/30) is merged.

To apply the fix now, build from the PR branch and run setup/sync with auto-update disabled:

```bash
git clone --branch fix/dsh-reasoning-compat --single-branch https://github.com/noire113-dev/opencode-console-cli.git
cd opencode-console-cli && bun install && bun run build

# First-time setup (or use `sync --refresh-agents` if already connected)
OPENCODE_CONSOLE_AUTO_UPDATE=off node dist/npm/index.js setup deepseek-harness --go
```

Then restart DeepSeek Harness.

## Configuration (Optional)

You can customize caching or timeout in your profile's `cordis.patch.yml`:

```yaml
- id: dsh-opencode-go-status
  config:
    opencodeBaseUrl: https://opencode.ai/zen/go
    cacheMs: 30000
    timeoutMs: 12000
```

## License

[MIT](LICENSE)
