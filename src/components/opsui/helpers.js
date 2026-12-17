// Shared class-name tokens and small utilities used by both OpsBuilder and
// OpsCreator. Extracted verbatim from OpsBuilderPage.jsx.
export const cls = (...args) => args.filter(Boolean).join(" ");

export const slugify = (name) =>
	(name || "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 60) || "mission";

export const labelCls = "block text-sm font-medium text-gray-400 mb-2";
export const secondaryBtnCls =
	"text-sm font-medium px-3 py-1.5 rounded-lg border border-lines text-fontz hover:bg-highlight hover:text-white transition-colors";
export const chipCls =
	"py-2 px-1 border rounded-sm font-mono text-[10px] tracking-widest uppercase transition-all";
export const chipActiveCls = "border-btn/50 bg-btn/10 text-btn";
export const chipInactiveCls =
	"border-lines/15 text-lines/40 hover:border-lines/30 hover:text-fontz/60";
