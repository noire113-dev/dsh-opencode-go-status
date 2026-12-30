// @ts-check
import { readFileSync, existsSync } from "node:fs";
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

function isTrustedLegacyRequest(req, allowedHosts) {
	const headers = req.headers ?? {};
	const host = String(headers.host || "").toLowerCase();
	if (!host || headers["sec-fetch-site"] === "cross-site") return false;

	const hostname = host.replace(/:\d+$/, "");
	const loopback = host === "::1" || ["127.0.0.1", "localhost", "[::1]"].includes(hostname);
	const allowed = Array.isArray(allowedHosts) && allowedHosts.some((entry) =>
		typeof entry === "string" && [host, hostname].includes(entry.toLowerCase())
	);
	if (!loopback && !allowed) return false;
	if (headers.origin === undefined) return true;

	try {
		const origin = new URL(headers.origin);
		if (origin.protocol !== "http:" && origin.protocol !== "https:") return false;
		return origin.host === new URL(`${origin.protocol}//${host}`).host;
	} catch {
		return false;
	}
}

function requestRejection(ctx, req, peer, allowedHosts) {
	const connection = typeof ctx.get === "function" ? ctx.get("connection") : ctx.connection;
	if (typeof connection?.admit !== "function") {
		if (!isTrustedLegacyRequest(req, allowedHosts)) return 403;
		const kind = peer?.principal?.kind;
		if (kind !== undefined && kind !== "owner") return 403;
		return;
	}
	if (!peer) {
		// Some 0.2.x servers dispatch without a peer. DSH 0.3+ admits the request before dispatch.
		const admitted = connection.admit(req);
		if (!admitted?.peer) return admitted?.rejection ?? 401;
		peer = admitted.peer;
	}
	if (peer?.principal?.kind !== "owner") return 403;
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

	const handleUsage = (force) => async (req, res, peer) => {
		res.setHeader("content-type", "application/json; charset=utf-8");
		res.setHeader("cache-control", "no-store");
		const rejection = requestRejection(ctx, req, peer, cfg.allowedHosts);
		if (rejection) {
			res.statusCode = rejection;
			res.end(JSON.stringify({ error: rejection === 401 ? "unauthorized" : "forbidden" }));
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
		auth: "required",
		handler: handleUsage(false)
	});
	registerRoute({
		kind: "exact",
		path: "/api/dsh-opencode-go-status/refresh",
		auth: "required",
		handler: handleUsage(true)
	});
}
