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
- **Privacy** — The host fetches usage with your OpenCode credentials. The browser receives usage data without the tokens.
- **Remote access** — On DSH `0.3.x` and `0.4.0-rc.2`, the usage and refresh routes require an authenticated owner.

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

## Important: Reasoning Effort & Thinking Compatibility (`@opencode/console`)

> [!IMPORTANT]
> **Strongly recommended for `@opencode/console` users:** Without [anomalyco/opencode-console-cli#30](https://github.com/anomalyco/opencode-console-cli/pull/30), DeepSeek Harness routes omit per-model `reasoningEfforts` and `compat` flags (`allowEmptySignature`, `forceAdaptiveThinking`), causing replayed `thinking` blocks to be rewritten as plain text, disabling the effort picker (`low`/`high`/`max`), and significantly degrading multi-turn coding accuracy, speed, and token efficiency.

### Measured Benchmark Impact (`opencode-go` in DSH)

| Metric | `dsh` Before Fix | `dsh` After Fix (PR #30) | `opencode` CLI (Baseline) |
| --- | --- | --- | --- |
| **Wire / Thinking Handling** | Anthropic fallback + thinking text pollution | Native (`reasoning_content` / valid compat) | Native (`reasoning_content`) |
| **Reasoning Effort (`low`/`high`/`max`)** | Unavailable (locked to default) | **Supported (`high`)** | Supported (`--variant high`) |
| **Total Score (94 pts)** | 70 / 94 (74.5%) ❌ | **94 / 94 (100%) ✅** | 94 / 94 (100%) ✅ |
| **API Output Speed (T4)** | 124.6 / 86.1 tok/s | **150.4 / 105.8 tok/s (+22%)** | Same native path |
| **Initial System Prompt** | ~7.5k tokens | **~7.5k tokens (lean)** | ~12.4k tokens (+4.9k heavier) |
| **T1 Single-turn Reasoning (3×2)** | 6/6 · 47.9s | 6/6 · 57.4s | 6/6 · 53.1s |
| **T2 5-file Bugfix (24×2)** | 24/48 · 165.2s · 60.5% cache | **48/48 · 61.4s · 77.5% cache** | 48/48 · 54.2s · 81.5% cache |
| **T3 Feature Impl `TxStore` (20×2)** | 40/40 · 239.7s · 81.8% cache | **40/40 · 208.0s · 87.3% cache** | 40/40 · 207.5s · 84.0% cache |
| **T3 Avg Billed In / Out** | 42.8k / 26.8k (heavy waste) | **33.2k / 19.2k (lowest)** | 35.5k / 19.8k |

### How to Apply (Until PR #30 Is Merged)

```bash
git clone --branch fix/dsh-reasoning-compat --single-branch https://github.com/noire113-dev/opencode-console-cli.git
cd opencode-console-cli && bun install && bun run build

# First-time setup (or run `sync --refresh-agents` if already connected)
OPENCODE_CONSOLE_AUTO_UPDATE=off node dist/npm/index.js setup deepseek-harness --go
```

Then restart DeepSeek Harness.

## Configuration (Optional)

For Tailscale Serve on DSH `0.3.x` and `0.4.0-rc.2`, add the exact Serve hostname (for example, `desktop.example.ts.net`) to DSH's `connection.trustedHosts`. DSH checks the Host and Origin headers.

The plugin's `allowedHosts` option applies only to legacy DSH `0.2.x` builds without connection admission. It accepts a list of hostnames or `host:port` entries in addition to loopback. If present, the HTTP or HTTPS Origin must match the request Host.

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
