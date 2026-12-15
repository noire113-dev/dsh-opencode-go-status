// @ts-check
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import os from "node:os";
import path from "node:path";

export const name = "dsh-opencode-go-status";
export const inject = ["webServer", "credentials"];

const DEFAULTS = {
	opencodeBaseUrl: "https://opencode.ai/zen/go",
	cacheMs: 30_000,
	timeoutMs: 12_000,
	allowedHosts: []
};

function redact(message) {
	return String(message)
		.replace(/sk-[A-Za-z0-9_\-]{6,}/g, "sk-***")
		.replace(/(bearer\s+)[A-Za-z0-9_.\-]{16,}/gi, "$1***");
}

function isTrustedRequest(req, allowedHosts) {
	const host = String(req?.headers?.host || "");
	const origin = String(req?.headers?.origin || "");
	const loopback = ["127.0.0.1", "localhost", "[::1]", "::1"];
	const hostOk = loopback.some((h) => host === h || host.startsWith(h + ":"))
		|| allowedHosts.some((a) => host === a || host.startsWith(a + ":"));
	if (!hostOk) return false;
	if (origin !== "" && origin !== "null") {
		const ok = origin.startsWith("http://127.0.0.1")
			|| origin.startsWith("http://localhost")
			|| origin.startsWith("http://[::1]");
		if (!ok) return false;
	}
	return true;
}

function readJsonSafe(filePath) {
	try {
		if (!existsSync(filePath)) return null;
		const raw = readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
		return JSON.parse(raw);
	} catch {
		return null;
	}
}

/**
 * Resolve candidate OpenCode Go tokens in priority order (host-side only):
 * 1. DSH credentials service: OPENCODE_CONSOLE_TOKEN
 * 2. ~/.local/share/opencode-console/credential.json (OpenCode Console OAuth)
 * 3. ~/.local/share/opencode/auth.json (OpenCode CLI login)
 * 4. DSH credentials service: OPENCODE_GO_API_KEY, OPENCODE_API_KEY
 */
async function collectCandidates(ctx) {
	/** @type {Array<{ source: string, token: string }>} */
	const out = [];
	const seen = new Set();
	const push = (source, token) => {
		if (typeof token !== "string") return;
		const trimmed = token.trim();
		if (!trimmed || seen.has(trimmed)) return;
		seen.add(trimmed);
		out.push({ source, token: trimmed });
	};

	const tryCred = async (refName, label) => {
		try {
			const hit = await ctx.credentials.resolve(refName);
			push(label, hit?.value);
		} catch {
			// ignore missing credential
		}
	};

	await tryCred("OPENCODE_CONSOLE_TOKEN", "dsh:OPENCODE_CONSOLE_TOKEN");

	const home = os.homedir();
	const consoleCred = readJsonSafe(path.join(home, ".local", "share", "opencode-console", "credential.json"));
	push("opencode-console", consoleCred?.access || consoleCred?.accessToken || consoleCred?.token);

	const opencodeAuth = readJsonSafe(path.join(home, ".local", "share", "opencode", "auth.json"));
	if (opencodeAuth && typeof opencodeAuth === "object") {
		for (const k of ["opencode-go", "opencode", "opencode-zen"]) {
			const entry = opencodeAuth[k];
			if (entry && typeof entry === "object") {
				push(`opencode:${k}`, entry.key || entry.access || entry.token || entry.apiKey);
			}
		}
	}

	await tryCred("OPENCODE_GO_API_KEY", "dsh:OPENCODE_GO_API_KEY");
	await tryCred("OPENCODE_API_KEY", "dsh:OPENCODE_API_KEY");

	return out;
}

async function fetchUsageWithFallback(ctx, cfg) {
	const candidates = await collectCandidates(ctx);
	if (candidates.length === 0) {
		return {
			usage: null,
			source: null,
			updatedAt: Date.now(),
			error: "missing-key"
		};
	}

	let lastError = "fetch-failed";
	const url = `${cfg.opencodeBaseUrl.replace(/\/+$/, "")}/v1/usage`;

	for (const candidate of candidates) {
		try {
			const res = await fetch(url, {
				headers: { Authorization: `Bearer ${candidate.token}` },
				signal: AbortSignal.timeout(cfg.timeoutMs)
			});
			if (res.status === 401 || res.status === 403) {
				lastError = res.status === 401 ? "unauthorized" : "no-subscription";
				continue;
			}
			if (!res.ok) {
				lastError = `http-${res.status}`;
				continue;
			}
			const body = await res.json();
			const usage = body?.usage ?? null;
			if (!usage || typeof usage !== "object") {
				lastError = "parse";
				continue;
			}
			return {
				usage,
				source: candidate.source,
				updatedAt: Date.now(),
				error: null
			};
		} catch (err) {
			lastError = redact(err instanceof Error ? err.message : String(err));
		}
	}

	return {
		usage: null,
		source: null,
		updatedAt: Date.now(),
		error: lastError
	};
}

function injectGraphRow(html, row) {
	const marker = "window.__DSH_BOOT__ = ";
	const start = html.indexOf(marker);
	if (start === -1) return html;
	const bodyStart = start + marker.length;
	const end = html.indexOf("</script>", bodyStart);
	if (end === -1) return html;
	let graph;
	try {
		graph = JSON.parse(html.slice(bodyStart, end).trim());
	} catch {
		return html;
	}
	if (!Array.isArray(graph)) return html;
	if (graph.some((entry) => entry !== null && typeof entry === "object" && entry.id === row.id)) return html;
	graph.push(row);
	return html.slice(0, bodyStart) + JSON.stringify(graph).replaceAll("<", "\\u003c") + html.slice(end);
}

export function apply(ctx, rawConfig = {}) {
	const raw = { ...DEFAULTS, ...(rawConfig ?? {}) };
	const cfg = {
		...raw,
		cacheMs: Math.min(600_000, Math.max(2_000, Number(raw.cacheMs) || 30_000)),
		timeoutMs: Math.min(30_000, Math.max(2_000, Number(raw.timeoutMs) || 12_000))
	};

	let cache = null;
	let inFlight = null;

	const getUsage = async (force = false) => {
		const now = Date.now();
		if (!force && cache && now - cache.at < cfg.cacheMs) {
			return cache.data;
		}
		if (!force && inFlight) return inFlight;

		inFlight = fetchUsageWithFallback(ctx, cfg)
			.then((data) => {
				if (!data.error) {
					cache = { at: Date.now(), data };
				}
				return data;
			})
			.finally(() => {
				inFlight = null;
			});

		return inFlight;
	};

	const handleUsage = (force) => async (req, res) => {
		res.setHeader("content-type", "application/json; charset=utf-8");
		res.setHeader("cache-control", "no-store");
		if (!isTrustedRequest(req, cfg.allowedHosts)) {
			res.statusCode = 403;
			res.end(JSON.stringify({ error: "forbidden" }));
			return;
		}
		const result = await getUsage(force);
		res.end(JSON.stringify(result));
	};

	const registerRoute = (route) => {
		ctx.effect(() => ctx.webServer.register(route));
	};

	registerRoute({
		kind: "exact",
		path: "/api/dsh-opencode-go-status/usage",
		handler: handleUsage(false)
	});
	registerRoute({
		kind: "exact",
		path: "/api/dsh-opencode-go-status/refresh",
		handler: handleUsage(true)
	});

	const bundlePath = new URL("./client.js", import.meta.url);
	let bundleBytes = null;
	try {
		bundleBytes = readFileSync(bundlePath);
	} catch {
		// client bundle missing
	}
	if (bundleBytes !== null) {
		const rev = createHash("sha1").update(bundleBytes).digest("hex").slice(0, 12);
		registerRoute({
			kind: "exact",
			path: "/dsh-opencode-go-status/client.js",
			handler: async (_req, res) => {
				res.setHeader("content-type", "text/javascript; charset=utf-8");
				res.setHeader("cache-control", "no-cache");
				res.end(bundleBytes);
			}
		});
		ctx.effect(() =>
			ctx.webServer.tapIndex((html) =>
				injectGraphRow(html, {
					id: "dsh-opencode-go-status",
					url: `/dsh-opencode-go-status/client.js?rev=${rev}`,
					rev,
					inject: ["@deepseek-ai/dsh-client-runtime"],
					immediately: true
				})
			)
		);
	}
}
