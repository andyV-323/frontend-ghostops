import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MAPS } from "./maps";
import { AUROA, GOLEM, PROVINCE, SECTORS } from "@/config";

// markers come from the location files; polygons come from the region files
const LOCATIONS = { ...AUROA, ...GOLEM };
const REGIONS = { ...PROVINCE, ...SECTORS };

// Matches --color-blk / --color-lines in src/index.css — Leaflet's vector
// layers take raw hex, not Tailwind classes, so these are kept in sync by
// hand with the app's real theme instead of the arbitrary purple (#9a86c4)
// these used before.
const THEME_BLK = "#000000";
const THEME_LINES = "#8ca89e";

// Color-coded by step kind so a pin is scannable at a glance without an
// arm-toolbar telling the user "what mode you're in". Insertion/Rally/
// Extraction are fixed roles, not a sequence, so they get a letter instead
// of a number; Bases (i.e. "missions") are numbered in placement order —
// see useMissionMarkers' missionNumber.
const KIND_ICON_CLASS = {
	infil: "bg-green-900/90 text-green-200 border-green-400",
	exfil: "bg-red-900/90 text-red-200 border-red-400",
	rally: "bg-sky-900/90 text-sky-200 border-sky-400",
};
const KIND_GLYPH = {
	infil: "I",
	exfil: "E",
	rally: "R",
};
function numberedIcon(number, selected, kind) {
	const cls =
		selected ? "bg-btn text-black border-white"
		: (KIND_ICON_CLASS[kind] ?? "bg-blk text-btn border-btn");
	const glyph = KIND_GLYPH[kind] ?? number;
	return L.divIcon({
		className: "",
		html: `<div class="${cls} flex items-center justify-center w-6 h-6 rounded-full border-2 font-mono text-[11px] font-bold shadow-lg">${glyph}</div>`,
		iconSize: [24, 24],
		iconAnchor: [12, 12],
		popupAnchor: [0, -12],
	});
}

// IslandMap renders one island's tiles, its base location markers, its
// region polygons, and (separately) the mission's placed step markers.
// Base locations + regions are built once per `island`; mission markers
// live in their own effect/layer so placing/editing steps never rebuilds
// the tile layer or the ~600-marker base layer.
export default function IslandMap({
	island = "auroa",
	onLocationClick,
	onMapClick,
	onMapReady,
	showRegions = true,
	baseLayerVisible = true,
	missionMarkers = [],
	selectedStepId = null,
	flyToTarget = null,
	renderer,
}) {
	const ref = useRef(null);
	const mapRef = useRef(null);
	const px2llRef = useRef(null);
	const baseGroupRef = useRef(null);
	const regionGroupRef = useRef(null);
	const missionGroupRef = useRef(null);

	// Base-location click handlers are bound once inside the island-keyed
	// effect below (so mission-state changes don't rebuild ~600 markers).
	// Route them through a ref so a non-memoized onLocationClick from the
	// parent never goes stale between island switches.
	const onLocationClickRef = useRef(onLocationClick);
	onLocationClickRef.current = onLocationClick;

	// Raw click-anywhere handler (not just on a predefined location dot) —
	// same ref-forwarding reason as onLocationClickRef above.
	const onMapClickRef = useRef(onMapClick);
	onMapClickRef.current = onMapClick;

	// Exposes the raw Leaflet map instance once, for callers that need to
	// do their own imperative Leaflet work (e.g. MapWorkspace opening a
	// popup) without IslandMap itself knowing anything about that domain.
	const onMapReadyRef = useRef(onMapReady);
	onMapReadyRef.current = onMapReady;

	// ── Map + tile layer + base locations + region polygons — island-keyed ──
	useEffect(() => {
		const cfg = MAPS[island];
		const vectorRenderer = renderer ?? L.canvas({ padding: 0.5 });
		const map = L.map(ref.current, {
			crs: L.CRS.Simple,
			minZoom: 0,
			maxZoom: cfg.native + 2,
			attributionControl: false,
			renderer: vectorRenderer,
		});
		mapRef.current = map;
		onMapReadyRef.current?.(map);

		// pixel [y,x] (calibrated space) -> LatLng on the tiles
		const px2ll = (y, x) =>
			map.unproject(
				[x * (cfg.W / cfg.srcW), cfg.H - y * (cfg.H / cfg.srcH)],
				cfg.native,
			);
		// Inverse of px2ll — LatLng (e.g. from a raw map click) -> pixel [y,x]
		// in the same calibrated space loc.mapCoordinates/step.coords use.
		const ll2px = (latlng) => {
			const p = map.project(latlng, cfg.native);
			return [(cfg.H - p.y) * (cfg.srcH / cfg.H), p.x * (cfg.srcW / cfg.W)];
		};
		px2llRef.current = { px2ll, ll2px, cfg };

		// Click anywhere (not just a predefined location dot) — feeds the
		// map-click popup menu. Dot clicks stop propagation (see the
		// circleMarker handler below) so this doesn't double-fire for those.
		map.on("click", (e) => onMapClickRef.current?.(ll2px(e.latlng), e.latlng));

		const sw = map.unproject([0, cfg.H], cfg.native);
		const ne = map.unproject([cfg.W, 0], cfg.native);
		const bounds = L.latLngBounds(sw, ne);

		L.tileLayer(cfg.tileUrl, {
			tileSize: 256,
			minZoom: 0,
			maxZoom: cfg.native + 2,
			minNativeZoom: 0,
			maxNativeZoom: cfg.native,
			noWrap: true,
			bounds,
			errorTileUrl: cfg.tileUrl.replace("{z}/{y}/{x}.webp", "blank.png"),
		}).addTo(map);

		map.setMaxBounds(bounds.pad(0.25));
		map.fitBounds(bounds);

		// The source tiles are sliced into a square power-of-2 grid, but the
		// real map content is a non-square rectangle (`bounds`), so tiles that
		// straddle the true edge carry baked-in white padding past it. `bounds`
		// on the tile layer only controls which tiles get *fetched*, not
		// sub-tile pixel clipping.
		//
		// Two manual-DOM approaches were tried and both broke on real Leaflet
		// internals: (1) clip-path on the tile pane — wrong coordinate space,
		// since Leaflet pans via a CSS transform on that pane and clip-path's
		// inset() is measured pre-transform; (2) plain positioned divs appended
		// to the container — invisible, since Leaflet sets z-index:400 on the
		// whole .leaflet-map-pane (tiles+overlays+markers as one stacking
		// unit), not just 200/400/600 on the sub-panes inside it, so anything
		// under 400 renders behind the tiles regardless of DOM position.
		// Real Leaflet vector layers sidestep all of this — they live in the
		// correct pane automatically and Leaflet keeps them in sync with pan/
		// zoom with no manual event wiring needed.
		const maskGroup = L.layerGroup().addTo(map);
		const outer = bounds.pad(1); // comfortably beyond maxBounds (pad 0.25)
		const maskStyle = { stroke: false, fillColor: "#000", fillOpacity: 1, interactive: false };
		L.rectangle([[bounds.getNorth(), outer.getWest()], [outer.getNorth(), outer.getEast()]], maskStyle).addTo(maskGroup); // top
		L.rectangle([[outer.getSouth(), outer.getWest()], [bounds.getSouth(), outer.getEast()]], maskStyle).addTo(maskGroup); // bottom
		L.rectangle([[bounds.getSouth(), outer.getWest()], [bounds.getNorth(), bounds.getWest()]], maskStyle).addTo(maskGroup); // left
		L.rectangle([[bounds.getSouth(), bounds.getEast()], [bounds.getNorth(), outer.getEast()]], maskStyle).addTo(maskGroup); // right

		// The container's real size (it's inside a flex/responsive layout)
		// isn't always settled yet on this first tick, so Leaflet can cache a
		// stale size and fit/center against the wrong box. ResizeObserver always
		// fires once with the current size right after observe() even if
		// nothing has "changed" yet, so this alone covers both the initial
		// settle and any later resize (sidebar toggles, breakpoint changes) —
		// a separate requestAnimationFrame call here raced this one and made
		// Leaflet throw mid-animation, so don't add one back.
		const resizeObserver = new ResizeObserver(() => {
			map.invalidateSize();
			map.fitBounds(bounds, { animate: false });
		});
		resizeObserver.observe(ref.current);

		const baseGroup = L.layerGroup();
		const regionGroup = L.layerGroup();
		const missionGroup = L.layerGroup().addTo(map);
		baseGroupRef.current = baseGroup;
		regionGroupRef.current = regionGroup;
		missionGroupRef.current = missionGroup;

		// base locations — circleMarkers on the canvas renderer, cheap at scale
		Object.entries(LOCATIONS).forEach(([groupKey, group]) => {
			const isl = group.map || (island === "golem" ? "golem" : "auroa");
			if (isl !== island) return;
			(group.locations || []).forEach((loc) => {
				const c = loc.mapCoordinates || loc.coordinates;
				if (!c) return;
				const marker = L.circleMarker(px2ll(c[0], c[1]), {
					renderer: vectorRenderer,
					radius: 4,
					color: THEME_BLK,
					weight: 1,
					fillColor: THEME_BLK,
					fillOpacity: 0.5,
				});
				// No bindPopup here — the placement-decision popup MapWorkspace
				// opens in response to onLocationClick covers it (shows the
				// location's name/type in its own header), and stacking a
				// second native popup on top of that would be confusing.
				marker.on("click", (e) => {
					L.DomEvent.stopPropagation(e);
					onLocationClickRef.current?.(loc, groupKey, marker.getLatLng());
				});
				marker.addTo(baseGroup);
			});
		});

		// region polygons — decorative only. They cover the whole province with
		// a fill, so they must stay non-interactive or they steal clicks from
		// the (much smaller) location circleMarkers drawn underneath on the
		// same canvas. Biome info is already surfaced via regionLink.js.
		Object.entries(REGIONS).forEach(([key, r]) => {
			const isl = r.map || "auroa";
			if (isl !== island || !r.polygon || r.polygon.length < 3) return;
			L.polygon(
				r.polygon.map(([y, x]) => px2ll(y, x)),
				{
					interactive: false,
					color: THEME_LINES,
					weight: 2,
					fillColor: THEME_LINES,
					fillOpacity: 0.12,
				},
			).addTo(regionGroup);
		});

		if (baseLayerVisible) baseGroup.addTo(map);
		if (showRegions) regionGroup.addTo(map);

		return () => {
			resizeObserver.disconnect();
			map.remove(); // removes all layers, including maskGroup
		}; // cleanup on unmount / island change
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [island]);

	// ── Base layer / region layer visibility — no rebuild ──
	useEffect(() => {
		const map = mapRef.current;
		const baseGroup = baseGroupRef.current;
		if (!map || !baseGroup) return;
		if (baseLayerVisible) baseGroup.addTo(map);
		else map.removeLayer(baseGroup);
	}, [baseLayerVisible]);

	useEffect(() => {
		const map = mapRef.current;
		const regionGroup = regionGroupRef.current;
		if (!map || !regionGroup) return;
		if (showRegions) regionGroup.addTo(map);
		else map.removeLayer(regionGroup);
	}, [showRegions]);

	// ── Mission step markers — its own layer, rebuilt on mission changes only ──
	useEffect(() => {
		const map = mapRef.current;
		const missionGroup = missionGroupRef.current;
		const conv = px2llRef.current;
		if (!map || !missionGroup || !conv) return;
		missionGroup.clearLayers();

		missionMarkers.forEach((step) => {
			if (!step.coords) return;
			const latlng = conv.px2ll(step.coords[0], step.coords[1]);
			const selected = step.id === selectedStepId;
			const marker = L.marker(latlng, {
				icon: numberedIcon(step.number, selected, step.kind),
				zIndexOffset: selected ? 1000 : 0,
			});
			marker.bindPopup(`<b>${step.label || ""}</b>`);
			if (step.onClick) {
				marker.on("click", (e) => {
					L.DomEvent.stopPropagation(e);
					step.onClick();
				});
			}
			marker.addTo(missionGroup);

			if (selected) map.flyTo(latlng, conv.cfg.native);
		});
	}, [missionMarkers, selectedStepId]);

	// ── Ad-hoc fly-to (e.g. from LocationSearch), independent of selection ──
	useEffect(() => {
		const map = mapRef.current;
		const conv = px2llRef.current;
		if (!map || !conv || !flyToTarget?.coords) return;
		map.flyTo(
			conv.px2ll(flyToTarget.coords[0], flyToTarget.coords[1]),
			conv.cfg.native,
		);
	}, [flyToTarget]);

	return (
		<div
			ref={ref}
			style={{ width: "100%", height: "100%", background: "#000" }}
		/>
	);
}
