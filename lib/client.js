// dsh-opencode-go-status — browser half
// Minimalist status ring mounted in conversation.input.left with click-to-open Usage popover.
window.__ModuleLoader__.load({
	id: "dsh-opencode-go-status",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		const jsxRuntime = require("react/jsx-runtime");
		const react = require("react");
		let createPortal = null;
		try {
			createPortal = require("react-dom")?.createPortal ?? null;
		} catch {
			createPortal = null;
		}
		const jsx = jsxRuntime.jsx;
		const jsxs = jsxRuntime.jsxs;

		const CSS_ID = "dsh-opencode-go-status/style.css";
		if (typeof document !== "undefined" && !document.querySelector(`style[data-plugin-css="${CSS_ID}"]`)) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-opencode-go-status";
			tag.dataset.pluginCss = CSS_ID;
			tag.textContent = [
				".ocgs-wrap{position:relative;display:inline-flex;align-items:center;flex:none;margin-left:2px}",
				".ocgs-btn{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:none;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,#9ca3af);cursor:pointer;transition:background .15s ease,color .15s ease;flex:none}",
				".ocgs-btn:hover,.ocgs-btn[data-open='true']{background:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.08));color:var(--dsw-alias-label-primary,#f3f4f6)}",
				".ocgs-pop{position:fixed;z-index:10050;width:276px;padding:14px 16px;border-radius:12px;background:var(--dsw-alias-bg-layer-2,#232428);border:1px solid var(--dsw-alias-border-l2,rgba(255,255,255,.11));box-shadow:0 8px 28px rgba(0,0,0,.42),0 1px 4px rgba(0,0,0,.25);color:var(--dsw-alias-label-primary,#eceef2);font-family:inherit;font-size:12px;line-height:17px;user-select:none;animation:ocgs-in .14s cubic-bezier(.16,1,.3,1);transform-origin:bottom left}",
				"@keyframes ocgs-in{from{opacity:0;transform:translateY(4px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}",
				".ocgs-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}",
				".ocgs-head-title{font-size:12px;font-weight:500;color:var(--dsw-alias-label-tertiary,#9ca3af)}",
				".ocgs-head-actions{display:inline-flex;align-items:center;gap:4px}",
				".ocgs-acc{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 6px;border:none;border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary,#9ca3af);font-family:inherit;font-size:11.5px;font-weight:500;cursor:pointer;transition:background .15s,color .15s;text-decoration:none}",
				".ocgs-acc:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.08));color:var(--dsw-alias-label-primary,#f3f4f6)}",
				".ocgs-ref{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:none;border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary,#9ca3af);cursor:pointer;transition:background .15s,color .15s}",
				".ocgs-ref:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.08));color:var(--dsw-alias-label-primary,#f3f4f6)}",
				".ocgs-group{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary,#f3f4f6);margin-bottom:8px;letter-spacing:-.01em}",
				".ocgs-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:5px 0}",
				".ocgs-row-l{display:flex;flex-direction:column;min-width:0}",
				".ocgs-row-name{font-size:12.5px;font-weight:500;color:var(--dsw-alias-label-secondary,#d1d5db);line-height:18px}",
				".ocgs-row-sub{font-size:11.5px;color:var(--dsw-alias-label-tertiary,#8b919d);line-height:16px;font-variant-numeric:tabular-nums}",
				".ocgs-row-r{display:flex;align-items:center;gap:8px;flex:none}",
				".ocgs-pct{font-size:12.5px;font-weight:500;color:var(--dsw-alias-label-secondary,#d1d5db);font-variant-numeric:tabular-nums;white-space:nowrap}",
				".ocgs-err{font-size:12px;color:var(--dsw-alias-label-secondary,#d1d5db);padding:4px 0;line-height:17px}",
				".ocgs-spin{animation:ocgs-spin .8s linear infinite}@keyframes ocgs-spin{to{transform:rotate(360deg)}}"
			].join("");
			document.head.appendChild(tag);
		}

		function clampPct(val) {
			const n = Number(val);
			if (!Number.isFinite(n)) return 0;
			return Math.max(0, Math.min(100, Math.round(n)));
		}

		function leftPercent(win) {
			if (!win || typeof win !== "object") return null;
			return clampPct(100 - clampPct(win.percent));
		}

		function ringColor(left) {
			if (left === null) return "var(--dsw-alias-label-tertiary,#7a808c)";
			if (left >= 50) return "#569c65";
			if (left >= 25) return "#c7944a";
			return "#c96666";
		}

		function formatReset(resetsAt, nowMs) {
			if (!resetsAt) return "";
			const target = typeof resetsAt === "number" ? resetsAt : Date.parse(resetsAt);
			if (!Number.isFinite(target)) return "";
			const diffSec = Math.max(0, Math.floor((target - nowMs) / 1000));
			if (diffSec < 60) return "Resets soon";
			const mins = Math.floor(diffSec / 60);
			const hours = Math.floor(mins / 60);
			const days = Math.floor(hours / 24);
			if (days > 0) {
				const remH = hours % 24;
				return remH > 0 ? `Resets in ${days}d ${remH}h` : `Resets in ${days}d`;
			}
			if (hours > 0) {
				const remM = mins % 60;
				return remM > 0 ? `Resets in ${hours}h ${remM}m` : `Resets in ${hours}h`;
			}
			return `Resets in ${mins}m`;
		}

		function RingSvg({ left, size = 16, stroke = 2, muted = false }) {
			const r = (size - stroke) / 2;
			const c = 2 * Math.PI * r;
			const ratio = left === null ? 0.72 : Math.max(0, Math.min(1, left / 100));
			const offset = c * (1 - ratio);
			const color = muted ? "rgba(255,255,255,0.58)" : ringColor(left);
			return jsxs("svg", {
				width: size,
				height: size,
				viewBox: `0 0 ${size} ${size}`,
				style: { display: "block", flex: "none", transform: "rotate(-90deg)" },
				children: [
					jsx("circle", {
						cx: size / 2,
						cy: size / 2,
						r,
						fill: "none",
						stroke: "currentColor",
						strokeOpacity: 0.22,
						strokeWidth: stroke
					}),
					jsx("circle", {
						cx: size / 2,
						cy: size / 2,
						r,
						fill: "none",
						stroke: color,
						strokeWidth: stroke,
						strokeLinecap: "round",
						strokeDasharray: c,
						strokeDashoffset: offset,
						style: { transition: "stroke-dashoffset .35s ease, stroke .25s ease" }
					})
				]
			});
		}

		function ExternalLinkIcon() {
			return jsx("svg", {
				width: 11,
				height: 11,
				viewBox: "0 0 24 24",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: 2.1,
				strokeLinecap: "round",
				strokeLinejoin: "round",
				children: jsxs(react.Fragment, {
					children: [
						jsx("path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" }),
						jsx("polyline", { points: "15 3 21 3 21 9" }),
						jsx("line", { x1: 10, y1: 14, x2: 21, y2: 3 })
					]
				})
			});
		}

		function RefreshIcon({ spinning }) {
			return jsx("svg", {
				width: 13,
				height: 13,
				viewBox: "0 0 24 24",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: 2,
				strokeLinecap: "round",
				strokeLinejoin: "round",
				className: spinning ? "ocgs-spin" : undefined,
				children: jsxs(react.Fragment, {
					children: [
						jsx("path", { d: "M21 12a9 9 0 1 1-2.64-6.36" }),
						jsx("polyline", { points: "21 3 21 9 15 9" })
					]
				})
			});
		}

		function StatusWidget() {
			const [state, setState] = react.useState({ usage: null, error: null, loading: true, source: null });
			const [open, setOpen] = react.useState(false);
			const [pos, setPos] = react.useState({ left: 0, bottom: 0 });
			const [nowMs, setNowMs] = react.useState(() => Date.now());
			const btnRef = react.useRef(null);
			const popRef = react.useRef(null);

			const load = react.useCallback(async (force = false) => {
				setState((s) => ({ ...s, loading: true }));
				try {
					const url = force ? "api/dsh-opencode-go-status/refresh" : "api/dsh-opencode-go-status/usage";
					const res = await fetch(url, { cache: "no-store" });
					const data = await res.json();
					setState({
						usage: data?.usage ?? null,
						error: data?.error ?? null,
						source: data?.source ?? null,
						loading: false
					});
				} catch {
					setState((s) => ({ ...s, error: "network", loading: false }));
				}
			}, []);

			react.useEffect(() => {
				load(false);
				const poll = setInterval(() => load(false), 60_000);
				const onVis = () => {
					if (document.visibilityState === "visible") load(false);
				};
				document.addEventListener("visibilitychange", onVis);
				return () => {
					clearInterval(poll);
					document.removeEventListener("visibilitychange", onVis);
				};
			}, [load]);

			react.useEffect(() => {
				if (!open) return;
				setNowMs(Date.now());
				const tick = setInterval(() => setNowMs(Date.now()), 30_000);
				return () => clearInterval(tick);
			}, [open]);

			const updatePosition = react.useCallback(() => {
				const el = btnRef.current;
				if (!el) return;
				const rect = el.getBoundingClientRect();
				const popW = 276;
				const left = Math.max(12, Math.min(window.innerWidth - popW - 12, rect.left));
				const bottom = Math.max(12, window.innerHeight - rect.top + 10);
				setPos({ left, bottom });
			}, []);

			react.useEffect(() => {
				if (!open) return;
				updatePosition();
				const onDocDown = (e) => {
					if (btnRef.current?.contains(e.target) || popRef.current?.contains(e.target)) return;
					setOpen(false);
				};
				const onKey = (e) => {
					if (e.key === "Escape") setOpen(false);
				};
				document.addEventListener("mousedown", onDocDown);
				document.addEventListener("keydown", onKey);
				window.addEventListener("resize", updatePosition);
				return () => {
					document.removeEventListener("mousedown", onDocDown);
					document.removeEventListener("keydown", onKey);
					window.removeEventListener("resize", updatePosition);
				};
			}, [open, updatePosition]);

			const rollingLeft = leftPercent(state.usage?.rolling);
			const weeklyLeft = leftPercent(state.usage?.weekly);
			const monthlyLeft = leftPercent(state.usage?.monthly);

			const validLefts = [rollingLeft, weeklyLeft, monthlyLeft].filter((v) => v !== null);
			const minLeft = validLefts.length > 0 ? Math.min(...validLefts) : null;

			const rows = [
				{ key: "rolling", label: "5h limit", win: state.usage?.rolling, left: rollingLeft },
				{ key: "weekly", label: "Weekly limit", win: state.usage?.weekly, left: weeklyLeft },
				{ key: "monthly", label: "Monthly limit", win: state.usage?.monthly, left: monthlyLeft }
			].filter((r) => r.win);

			const popoverNode = open
				? jsxs("div", {
						ref: popRef,
						className: "ocgs-pop",
						style: { left: `${pos.left}px`, bottom: `${pos.bottom}px` },
						onClick: (e) => e.stopPropagation(),
						children: [
							jsxs("div", {
								className: "ocgs-head",
								children: [
									jsx("span", { className: "ocgs-head-title", children: "Usage" }),
									jsxs("div", {
										className: "ocgs-head-actions",
										children: [
											jsxs("button", {
												type: "button",
												className: "ocgs-acc",
												title: "Open OpenCode Console",
												onClick: () => {
													window.open("https://opencode.ai/console", "_blank", "noopener,noreferrer");
												},
												children: [jsx("span", { children: "Account" }), jsx(ExternalLinkIcon, {})]
											}),
											jsx("button", {
												type: "button",
												className: "ocgs-ref",
												title: "Refresh",
												onClick: () => load(true),
												children: jsx(RefreshIcon, { spinning: state.loading })
											})
										]
									})
								]
							}),
							jsx("div", { className: "ocgs-group", children: "OpenCode Go" }),
							state.error
								? jsx("div", {
										className: "ocgs-err",
										children:
											state.error === "missing-key"
												? "No OpenCode credentials found. Sign in to OpenCode Console / CLI or set OPENCODE_GO_API_KEY."
												: `Could not load usage (${state.error}).`
									})
								: rows.length === 0
									? jsx("div", {
											className: "ocgs-err",
											children: state.loading ? "Loading…" : "No usage window data."
										})
									: rows.map((row) =>
											jsxs(
												"div",
												{
													className: "ocgs-row",
													children: [
														jsxs("div", {
															className: "ocgs-row-l",
															children: [
																jsx("span", { className: "ocgs-row-name", children: row.label }),
																row.win?.resetsAt &&
																	jsx("span", {
																		className: "ocgs-row-sub",
																		children: formatReset(row.win.resetsAt, nowMs)
																	})
															]
														}),
														jsxs("div", {
															className: "ocgs-row-r",
															children: [
																jsx("span", {
																	className: "ocgs-pct",
																	children: `${row.left}% left`
																}),
																jsx(RingSvg, {
																	left: row.left,
																	size: 16,
																	stroke: 2
																})
															]
														})
													]
												},
												row.key
											)
										)
						]
					})
				: null;

			return jsxs("span", {
				className: "ocgs-wrap",
				children: [
					jsx("button", {
						ref: btnRef,
						type: "button",
						className: "ocgs-btn",
						"data-open": open ? "true" : "false",
						"aria-label": "OpenCode Go Usage",
						title: minLeft !== null ? `OpenCode Go: ${minLeft}% left` : "OpenCode Go Usage",
						onClick: (e) => {
							e.stopPropagation();
							updatePosition();
							setOpen((v) => !v);
						},
						children: jsx(RingSvg, {
							left: minLeft,
							size: 16,
							stroke: 1.8,
							muted: true
						})
					}),
					popoverNode && (createPortal && typeof document !== "undefined" ? createPortal(popoverNode, document.body) : popoverNode)
				]
			});
		}

		const inject = ["slots"];
		function apply(ctx) {
			ctx.effect(
				() => ctx.slots.inject("conversation.input.left", () =>
					ctx.slots.register(
						{
							name: "conversation.input.left",
							id: "dsh-opencode-go-status",
							priority: 100
						},
						StatusWidget
					)
				),
				"dsh-opencode-go-status: conversation.input.left"
			);
		}

		exports.name = "dsh-opencode-go-status";
		exports.inject = inject;
		exports.apply = apply;
		return exports;
	}
});
