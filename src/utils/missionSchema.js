// missionSchema.js — mission object shape, defaults, and migration

export const SCHEMA_VERSION = 1;

export const PROVINCE_DISPLAY_NAMES = {
	CapeNorth: "Cape North",
	DriftwoodIslets: "Driftwood Islets",
	Golem1: "Golem Island — Sector 1",
	Golem2: "Golem Island — Sector 2",
	Golem3: "Golem Island — Sector 3",
	WildCoast: "Wild Coast",
	SmugglersCoves: "Smugglers Coves",
	WhalersBay: "Whalers Bay",
	FenBog: "Fen Bog",
	SinkingCountry: "Sinking Country",
	GoodHopeMountain: "Good Hope Mountain",
	SilentMountain: "Silent Mountain",
	MountHodgson: "Mount Hodgson",
	Channels: "The Channels",
	SealIslands: "Seal Islands",
	NewArgyll: "New Argyll",
	NewStirling: "New Stirling",
	WindyIslands: "Windy Islands",
	Infinity: "Infinity",
	Liberty: "Liberty",
	RestrictedArea01: "Restricted Area 01",
	LakeCountry: "Lake Country",
};

export const ROE_RULES = [
	{ id: "suppressed_only", label: "Suppressed Weapons Only" },
	{ id: "No_Suppressors", label: "No Suppressors" },
	{ id: "suppressed_pistol", label: "Suppressed Pistol Only" },
	{ id: "no_hud", label: "No HUD" },
	{ id: "no_minimap", label: "No Minimap" },
	{ id: "stealth_mandatory", label: "Stealth Mandatory — Fail on Compromise" },
	{ id: "no_revives", label: "No Revives" },
	{ id: "no_drone", label: "No Drones" },
	{ id: "no_thermal", label: "No Thermal Vision" },
	{ id: "night_ops_only", label: "Night Ops Only" },
	{ id: "no_fast_travel", label: "No Fast Travel" },
	{ id: "permadeath", label: "Permadeath" },
];

export const ROE_RULE_MAP = Object.fromEntries(ROE_RULES.map((r) => [r.id, r]));

export const OBJECTIVE_TYPES = [
	"Direct Action",
	"HVT Elimination",
	"HVT Capture",
	"Personnel Recovery",
	"Hostage Rescue",
	"Reconnaissance",
	"Intelligence Gathering",
	"Surveillance",
	"Sabotage",
	"Infrastructure Attack",
	"Drone Neutralization",
	"Technology Recovery",
	"Convoy Interdiction",
	"Convoy Escort",
	"Vehicle Recovery",
	"Facility Assault",
	"Stronghold Clearance",
	"Covert Infiltration",
	"Covert Extraction",
	"Counterattack",
	"Area Defense",
	"VIP Protection",
	"Civilian Evacuation",
	"Resistance Support",
	"Search and Rescue",
	"Crash Site Recovery",
	"Maritime Interdiction",
	"Airfield Assault",
	"Explosive Ordnance Disposal",
	"Combat Search and Rescue",
	"Counterintelligence",
	"Electronic Warfare",
	"Target Designation",
	"Long-Range Patrol",
	"Multi-Objective Operation",
];

// Target is a free-text person name for these objective types
export const PERSON_TARGET_TYPES = new Set([
	"HVT Elimination",
	"HVT Capture",
	"Personnel Recovery",
	"Hostage Rescue",
	"VIP Protection",
	"Search and Rescue",
	"Combat Search and Rescue",
]);
// Target is a vehicle name from GARAGE for these objective types
export const VEHICLE_TARGET_TYPES = new Set(["Vehicle Recovery"]);
// All others: target is a province location name

export const INFIL_EXFIL_TYPES = [
	"Bivouac",
	"Terrain Location",
	"Base",
	"Abandoned Location",
];
export const APPROACH_DIRECTIONS = ["North", "South", "East", "West"];
export const PLATFORMS = ["PC", "Console", "Any"];
export const WORLDS = [
	"Any",
	"Classic",
	"Resistance",
	"Amber Sky",
	"Motherland",
];
export const DIFFICULTIES = ["Arcade", "Regular", "Advanced", "Extreme"];
// Military (24-hour) time slots, on the hour, plus "Any" as the no-preference default.
export const TIMES_OF_DAY = [
	"Any",
	...Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, "0")}00`),
];
// Old named periods (pre-24-hour-time) mapped to a representative hour, so
// existing drafts/links still show a valid selection instead of a blank one.
const LEGACY_TIME_OF_DAY = {
	Discretion: "Any",
	Dawn: "0600",
	Day: "1200",
	Dusk: "1800",
	Night: "0000",
};
export const LOADOUT_MODES = ["Locked", "Recommended"];
export const LIST_MODES = ["None", "All", "List"];
export const MODS = ["Spartan Mod", "Fear the Radio"];

export const defaultObjective = () => ({
	type: "HVT Elimination",
	targetId: "",
	locationId: null,
	note: "",
});

// A base is the anchor point for the objectives staged from it.
export const defaultBase = () => ({
	locationId: null,
	note: "",
	objectives: [],
});

export const defaultExfil = () => ({
	type: "Terrain Location",
	locationId: null,
	note: "",
});

// A rally point is an untyped fallback meeting spot — just a place + note,
// no objectives nested under it like a Base.
export const defaultRally = () => ({
	locationId: null,
	note: "",
});

export const defaultWeaponSlot = () => ({ weaponId: "", attachments: {} });

// An additional province visited within the same phase, after the phase's
// primary province. approachFrom records the compass direction it's
// entered from so a map can later draw a base-to-base travel line. Not
// used by OpsCreator's own UI, but OpsBuilder's "Additional Provinces"
// section actively reads/writes this — do not remove while OpsBuilder
// still exists.
export const defaultExtraProvince = () => ({
	provinceId: "",
	approachFrom: "North",
	bases: [defaultBase()],
});

export const defaultLeg = () => ({
	provinceId: "",
	// infil stays a non-null object (OpsBuilder's LegBlock reads leg.infil.type
	// etc. unconditionally, no null-guard) — OpsCreator instead hides it from
	// the phase list until it's actually been placed (see flattenSteps).
	infil: { type: "Terrain Location", locationId: null, note: "" },
	// Starts empty — a fresh phase should have nothing pre-built; the user
	// adds a Base via "+ Base" or by clicking the map and picking "Mission".
	bases: [],
	rallyPoints: [],
	extraProvinces: [],
	exfil: null,
});

export const defaultMission = () => ({
	schemaVersion: SCHEMA_VERSION,
	meta: {
		kind: "mission", // "mission" | "challenge"
		name: "",
		author: "",
		platform: "Any",
		world: "Any",
		difficulty: "Regular",
		timeOfDay: "Any",
		sitrep: "",
	},
	legs: [defaultLeg()],
	roe: { rules: [], custom: "" },
	restrictions: {
		loadout: {
			mode: "Recommended",
			primary: defaultWeaponSlot(),
			secondary: defaultWeaponSlot(),
			sidearm: defaultWeaponSlot(),
		},
		items: { mode: "All", list: [] },
		perks: { mode: "All", list: [] },
		vehicles: { mode: "All", list: [], custom: "" },
		mods: { list: [], custom: "" },
	},
});

// Objectives used to live in a flat list alongside bases; they now nest under
// the base they're staged from. Fold old drafts/links into the new shape.
function migrateBaseGroups(rawBases, legacyObjectives) {
	// Distinguish "explicitly an empty array" (a fresh, intentionally-blank
	// phase from defaultLeg()) from "missing/undefined" (pre-bases-feature
	// data, where a legacy flat `objectives` array might have real content
	// to recover) — collapsing both to [] here would make every reload of a
	// blank phase through migrate() grow a synthetic placeholder base.
	const bases = Array.isArray(rawBases) ? rawBases : null;
	const alreadyNested =
		bases && bases.length > 0 && bases.every((b) => Array.isArray(b?.objectives));

	if (alreadyNested) {
		// b.objectives is guaranteed an array here (checked above), so an
		// empty one is a deliberate "nothing chosen yet" state, not legacy
		// data to recover — map it straight through, no placeholder.
		return bases.map((b) => ({
			...defaultBase(),
			...b,
			objectives: b.objectives.map((o) => ({ ...defaultObjective(), ...o })),
		}));
	}

	const objectives =
		Array.isArray(legacyObjectives) ?
			legacyObjectives.map((o) => ({ ...defaultObjective(), ...o }))
		:	[];

	if (bases && bases.length > 0) {
		// Bases exist but aren't nested yet (very old shape) — fold legacy
		// objectives into the first one; the rest stay empty rather than
		// synthesizing placeholder content nobody chose.
		return bases.map((b, i) => ({
			...defaultBase(),
			...b,
			objectives: i === 0 ? objectives : [],
		}));
	}

	if (objectives.length > 0) {
		// Legacy flat objectives with no bases shape at all — recover them
		// into one synthesized base.
		return [{ ...defaultBase(), objectives }];
	}

	// Nothing to recover — stay blank (an explicit [] and a genuinely
	// missing field are treated the same: an unbuilt phase, not a signal
	// to fabricate content).
	return bases ?? [];
}

// Tolerant migration — merges stored data onto defaults so new fields appear safely
export function migrate(raw) {
	if (!raw || typeof raw !== "object") return defaultMission();
	const base = defaultMission();
	return {
		...base,
		...raw,
		schemaVersion: SCHEMA_VERSION,
		meta: {
			...base.meta,
			...(raw.meta || {}),
			// Named periods (Dawn/Day/Dusk/Night/Discretion) predate 24-hour
			// time — map old drafts/links onto a representative hour.
			timeOfDay:
				LEGACY_TIME_OF_DAY[(raw.meta || {}).timeOfDay] ??
				((raw.meta || {}).timeOfDay ?? base.meta.timeOfDay),
			// "Standard" was never a real DIFFICULTIES value (old default bug) —
			// normalize any mission still carrying it.
			difficulty:
				DIFFICULTIES.includes((raw.meta || {}).difficulty) ?
					raw.meta.difficulty
				:	base.meta.difficulty,
		},
		legs:
			Array.isArray(raw.legs) && raw.legs.length > 0 ?
				raw.legs.map((leg) => ({
					...defaultLeg(),
					...leg,
					bases: migrateBaseGroups(leg.bases, leg.objectives),
					rallyPoints:
						Array.isArray(leg.rallyPoints) ?
							leg.rallyPoints.map((r) => ({ ...defaultRally(), ...r }))
						:	[],
					extraProvinces:
						Array.isArray(leg.extraProvinces) ?
							leg.extraProvinces.map((p) => ({
								...defaultExtraProvince(),
								...p,
								bases: migrateBaseGroups(p.bases, p.objectives),
							}))
						:	[],
				}))
			:	base.legs,
		roe: { ...base.roe, ...(raw.roe || {}) },
		restrictions: {
			...base.restrictions,
			...(raw.restrictions || {}),
			loadout: {
				...base.restrictions.loadout,
				...((raw.restrictions || {}).loadout || {}),
			},
			items: {
				...base.restrictions.items,
				...((raw.restrictions || {}).items || {}),
			},
			perks: {
				...base.restrictions.perks,
				...((raw.restrictions || {}).perks || {}),
			},
			vehicles: {
				...base.restrictions.vehicles,
				...((raw.restrictions || {}).vehicles || {}),
				// "Unlock Note" was renamed to "Custom Vehicle" — keep old drafts/links valid.
				custom:
					(raw.restrictions || {}).vehicles?.custom ??
					(raw.restrictions || {}).vehicles?.unlockNote ??
					base.restrictions.vehicles.custom,
			},
			mods: {
				...base.restrictions.mods,
				...((raw.restrictions || {}).mods || {}),
			},
		},
	};
}
