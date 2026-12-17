// useMissionMarkers.js — derives a flat, addressable list of mission "steps"
// (insertion / bases / objectives / extraction, in operation order) from the
// mission object, plus the marker layer IslandMap needs for the active
// island. Kept separate from IslandMap so mission edits never force the map
// to rebuild its base layer.
import { useMemo } from "react";

function label(legIndex, kind, baseIndex, objIndex, data) {
	const phase = `Phase ${legIndex + 1}`;
	if (kind === "infil") return `${phase} — Insertion`;
	if (kind === "exfil") return `${phase} — Extraction`;
	if (kind === "base") return `${phase} — Base ${baseIndex + 1}`;
	if (kind === "rally") return `${phase} — Rally Point ${baseIndex + 1}`;
	return `${phase} — Obj ${objIndex + 1}: ${data.type}`;
}

// Flattens every leg's infil, bases (+ nested objectives), and exfil into
// one ordered list, each with a synthetic id that encodes its path back
// into the mission object (parsed by parseStepId in OpsCreatorPage).
export function flattenSteps(mission) {
	const steps = [];
	(mission?.legs ?? []).forEach((leg, legIndex) => {
		// Unlike exfil (nullable), infil always exists as an object in the
		// schema for OpsBuilder's sake — so "has it actually been placed"
		// means checking for a loc, not just truthiness, or a fresh phase's
		// default infil would show up as an already-built step.
		if (leg.infil?.loc) {
			steps.push({
				id: `${legIndex}:infil`,
				legIndex,
				kind: "infil",
				data: leg.infil,
				label: label(legIndex, "infil"),
			});
		}
		(leg.rallyPoints ?? []).forEach((rally, rallyIndex) => {
			steps.push({
				id: `${legIndex}:r${rallyIndex}`,
				legIndex,
				rallyIndex,
				kind: "rally",
				data: rally,
				label: label(legIndex, "rally", rallyIndex),
			});
		});
		(leg.bases ?? []).forEach((base, baseIndex) => {
			steps.push({
				id: `${legIndex}:b${baseIndex}`,
				legIndex,
				baseIndex,
				kind: "base",
				data: base,
				label: label(legIndex, "base", baseIndex),
			});
			(base.objectives ?? []).forEach((obj, objIndex) => {
				steps.push({
					id: `${legIndex}:b${baseIndex}o${objIndex}`,
					legIndex,
					baseIndex,
					objIndex,
					kind: "objective",
					data: obj,
					label: label(legIndex, "objective", baseIndex, objIndex, obj),
				});
			});
		});
		if (leg.exfil) {
			steps.push({
				id: `${legIndex}:exfil`,
				legIndex,
				kind: "exfil",
				data: leg.exfil,
				label: label(legIndex, "exfil"),
			});
		}
	});
	return steps;
}

// Parses a step id produced by flattenSteps back into its path.
export function parseStepId(stepId) {
	const m = /^(\d+):(infil|exfil|r(\d+)|b(\d+)(?:o(\d+))?)$/.exec(stepId);
	if (!m) return null;
	const legIndex = Number(m[1]);
	if (m[2] === "infil" || m[2] === "exfil") return { legIndex, kind: m[2] };
	if (m[3] !== undefined) return { legIndex, kind: "rally", rallyIndex: Number(m[3]) };
	const baseIndex = Number(m[4]);
	if (m[5] === undefined) return { legIndex, kind: "base", baseIndex };
	return { legIndex, kind: "objective", baseIndex, objIndex: Number(m[5]) };
}

export default function useMissionMarkers(mission, { island, selectedStepId }) {
	const steps = useMemo(() => flattenSteps(mission), [mission]);

	const notOnMapSteps = useMemo(
		() => steps.filter((s) => !s.data?.loc?.coords),
		[steps],
	);

	// Only Bases ever carry their own map coords (an Objective is staged
	// from its Base, not placed independently — see handlePlace's "mission"
	// case) — so "mission" numbering is really Base numbering, counted in
	// placement order across the whole operation, independent of how many
	// Insertion/Rally/Extraction markers come before it. Those three get a
	// letter glyph instead (rendered by IslandMap's numberedIcon via kind).
	const missionMarkers = useMemo(() => {
		let missionNumber = 0;
		return steps
			.map((s) => {
				if (s.kind === "base") missionNumber += 1;
				return { ...s, missionNumber };
			})
			.filter((s) => s.data?.loc?.coords && s.data.loc.island === island)
			.map((s) => ({
				id: s.id,
				legIndex: s.legIndex,
				number: s.kind === "base" ? s.missionNumber : null,
				kind: s.kind,
				coords: s.data.loc.coords,
				label: s.label,
				selected: s.id === selectedStepId,
			}));
	}, [steps, island, selectedStepId]);

	return { steps, missionMarkers, notOnMapSteps };
}
