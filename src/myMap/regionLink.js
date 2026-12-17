// regionLink.js — reconciles the province/sector keys used by the location
// data (AUROA, GOLEM) with the region-polygon keys used by (PROVINCE,
// SECTORS). The two data sets were authored independently and disagree on a
// handful of names; this module is the single place that knows about it.
import { AUROA, GOLEM, PROVINCE, SECTORS } from "@/config";
import { PROVINCE_DISPLAY_NAMES } from "@/utils/missionSchema";

// Auroa: province keys mostly match region keys 1:1 except these five.
const AUROA_ALIASES = {
	SmugglersCoves: "SmugglersCove",
	NewArgyll: "NewArgyl",
	Infinity: "Infinty",
	RestrictedArea01: "RestrictedArea",
	NewStirling: "NewSterling",
};

const REGION_TO_PROVINCE = {};
const PROVINCE_TO_REGION = {};

function link(provinceKey, regionKey) {
	if (!provinceKey || !regionKey) return;
	PROVINCE_TO_REGION[provinceKey] = regionKey;
	REGION_TO_PROVINCE[regionKey] = provinceKey;
}

// Auroa — direct matches plus the known aliases.
Object.keys(AUROA).forEach((provinceKey) => {
	const regionKey =
		AUROA_ALIASES[provinceKey] ??
		(PROVINCE[provinceKey] ? provinceKey : null);
	link(provinceKey, regionKey);
});

// Golem — location groups are keyed Golem1/2/3 and carry a `sector`
// field ("sector01"); region groups are keyed Sector01/02/03. Match by
// that field, case-insensitively, instead of hardcoding the pairing.
const sectorKeysByLower = Object.fromEntries(
	Object.keys(SECTORS).map((k) => [k.toLowerCase(), k]),
);
Object.entries(GOLEM).forEach(([provinceKey, group]) => {
	const regionKey = sectorKeysByLower[(group.sector || "").toLowerCase()];
	link(provinceKey, regionKey);
});

export { REGION_TO_PROVINCE, PROVINCE_TO_REGION };

export function getRegionForProvince(provinceKey) {
	const regionKey = PROVINCE_TO_REGION[provinceKey];
	if (!regionKey) return null;
	return PROVINCE[regionKey] ?? SECTORS[regionKey] ?? null;
}

export function getBiome(provinceKey) {
	return getRegionForProvince(provinceKey)?.biome ?? "Unknown";
}

// PROVINCE_DISPLAY_NAMES doesn't cover every key (e.g. EggIsland) — fall
// back to the raw key rather than rendering blank.
export function getProvinceDisplayName(key) {
	return PROVINCE_DISPLAY_NAMES[key] ?? key;
}
