import { useEffect, useRef } from "react";
import L from "leaflet";
import IslandMap from "@/myMap/IslandMap";
import useMissionMarkers, { parseStepId } from "@/myMap/useMissionMarkers";
import { OBJECTIVE_TYPES } from "@/utils/missionSchema";

// Re-placing an existing step already knows its kind — map the step kind
// (as parseStepId returns it) to the same kind vocabulary handlePlace's
// create-path uses, so MapWorkspace can skip the menu entirely for replace.
const REPLACE_KIND = {
	infil: "insertion",
	exfil: "extraction",
	rally: "rally",
	base: "base",
	objective: "objective",
};

const MENU_LABEL = {
	insertion: "Insertion",
	extraction: "Extraction",
	rally: "Rally Point",
	mission: "Mission",
};

// The popup wrapper/tip/close-button are skinned dark via the .ops-popup
// CSS class (see index.css); these inner buttons are plain HTML (a vanilla
// Leaflet popup, not a React tree) so they use literal Tailwind utility
// classes matching this app's font-mono/tracking-widest button convention
// rather than the `cls()`-joined opsui chip classes.
const BTN_CLASS =
	"block w-full text-left px-3 py-2 rounded text-xs font-mono tracking-wide uppercase text-fontz hover:bg-highlight/60 hover:text-white transition-colors";

function headerHtml(loc) {
	const text = loc ? `${loc.name}${loc.type ? ` · ${loc.type}` : ""}` : "Custom Point";
	return `<div class="text-[10px] uppercase tracking-widest text-lines/70 px-3 pb-1.5 mb-1 border-b border-lines/20 font-semibold">${text}</div>`;
}
function stage1Html() {
	const buttons = Object.entries(MENU_LABEL)
		.map(([id, label]) => `<button type="button" data-choice="${id}" class="${BTN_CLASS}">${label}</button>`)
		.join("");
	return `<div class="flex flex-col min-w-[170px]">${buttons}</div>`;
}
function stage2Html() {
	const buttons = OBJECTIVE_TYPES.map(
		(t) => `<button type="button" data-mission-type="${t}" class="${BTN_CLASS}">${t}</button>`,
	).join("");
	return `<div class="flex flex-col min-w-[220px] max-h-64 overflow-y-auto">${buttons}</div>`;
}

export default function MapWorkspace({
	island,
	mission,
	selectedStepId,
	replaceTargetId,
	flyToTarget,
	onPlace,
	onSelectStep,
	onCancelReplace,
}) {
	const { missionMarkers } = useMissionMarkers(mission, { island, selectedStepId });
	const mapRef = useRef(null);
	const popupRef = useRef(null);

	useEffect(() => {
		if (!replaceTargetId) return;
		function onKeyDown(e) {
			if (e.key === "Escape") onCancelReplace();
		}
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [replaceTargetId, onCancelReplace]);

	function resolve(kind, coords, loc, groupKey, missionType) {
		onPlace({ kind, coords, loc, groupKey, missionType });
		popupRef.current?.close();
		popupRef.current = null;
	}

	// latlng is where the popup opens (the exact click point); coords is the
	// calibrated [y,x] pixel pair that gets stored on the mission (same
	// space as loc.mapCoordinates) — IslandMap hands both back since it
	// already computed them to route the click here in the first place.
	function handleClick(coords, latlng, loc, groupKey) {
		const map = mapRef.current;
		if (!map) return;

		// Re-placing an existing step — kind is already known, skip the menu.
		if (replaceTargetId) {
			const parsed = parseStepId(replaceTargetId);
			const kind = parsed ? REPLACE_KIND[parsed.kind] : null;
			if (kind) resolve(kind, coords, loc, groupKey);
			return;
		}

		const popup = L.popup({ closeButton: true, maxWidth: 260, className: "ops-popup" })
			.setLatLng(latlng)
			.setContent(headerHtml(loc) + stage1Html())
			.openOn(map);
		popupRef.current = popup;

		const el = popup.getElement();
		// Leaflet's own click-propagation guard on the popup wrapper doesn't
		// stop this click from also reaching the map's raw click handler
		// (confirmed empirically — without this, picking a menu option
		// immediately reopened a second popup underneath). Stop it explicitly.
		el?.addEventListener("click", (e) => {
			L.DomEvent.stopPropagation(e);
			const choiceBtn = e.target.closest("[data-choice]");
			const typeBtn = e.target.closest("[data-mission-type]");
			if (choiceBtn) {
				const choice = choiceBtn.dataset.choice;
				if (choice === "mission") {
					popup.setContent(stage2Html());
					return;
				}
				resolve(choice, coords, loc, groupKey);
			} else if (typeBtn) {
				resolve("mission", coords, loc, groupKey, typeBtn.dataset.missionType);
			}
		});
	}

	const markersWithClick = missionMarkers.map((m) => ({
		...m,
		onClick: () => onSelectStep(m.id),
	}));

	return (
		<div className='relative w-full h-full'>
			<IslandMap
				island={island}
				missionMarkers={markersWithClick}
				selectedStepId={selectedStepId}
				flyToTarget={flyToTarget}
				onMapReady={(map) => {
					mapRef.current = map;
				}}
				onLocationClick={(loc, groupKey, latlng) => {
					handleClick(loc.mapCoordinates, latlng, loc, groupKey);
				}}
				onMapClick={(coords, latlng) => {
					handleClick(coords, latlng, null, null);
				}}
			/>

			{replaceTargetId && (
				<div className='absolute top-3 left-1/2 -translate-x-1/2 z-[500] flex items-center gap-2 px-4 py-2 rounded-lg border border-btn/50 bg-blk/90 backdrop-blur text-sm text-fontz shadow-lg'>
					<span>{"Click the map to replace this step's location"}</span>
					<button
						type='button'
						onClick={onCancelReplace}
						className='text-lines/60 hover:text-fontz transition-colors ml-1'
						title='Cancel (Esc)'>
						✕
					</button>
				</div>
			)}
		</div>
	);
}
