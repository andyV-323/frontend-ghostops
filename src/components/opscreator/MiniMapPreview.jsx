import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MAPS } from "@/myMap/maps";
import { AUROA, PROVINCE } from "@/config";

// Matches --color-blk / --color-lines in src/index.css and IslandMap.jsx's
// own theme constants — kept in sync by hand since Leaflet's vector layers
// take raw hex, not Tailwind classes.
const THEME_BLK = "#000000";
const THEME_LINES = "#8ca89e";

// Read-only, non-interactive Auroa backdrop for the home page CTA. Lazy
// loaded (see Home.jsx) so Leaflet + tiles never hit the first-paint bundle.
export default function MiniMapPreview() {
	const ref = useRef(null);

	useEffect(() => {
		const cfg = MAPS.auroa;
		const reduceMotion = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;

		const map = L.map(ref.current, {
			crs: L.CRS.Simple,
			minZoom: 0,
			maxZoom: cfg.native,
			// This card is much smaller than the real map view, so integer
			// zoom snapping can leave the nearest level too coarse to cover
			// the full bounds (e.g. one low-res zoom-0 tile for the whole
			// island, blank past its edge). Continuous zoom lets fitBounds
			// land on the exact fractional level that fills the box.
			zoomSnap: 0,
			attributionControl: false,
			zoomControl: false,
			dragging: false,
			scrollWheelZoom: false,
			doubleClickZoom: false,
			boxZoom: false,
			keyboard: false,
			touchZoom: false,
			fadeAnimation: !reduceMotion,
			zoomAnimation: !reduceMotion,
		});

		const px2ll = (y, x) =>
			map.unproject(
				[x * (cfg.W / cfg.srcW), cfg.H - y * (cfg.H / cfg.srcH)],
				cfg.native,
			);
		const sw = map.unproject([0, cfg.H], cfg.native);
		const ne = map.unproject([cfg.W, 0], cfg.native);
		const bounds = L.latLngBounds(sw, ne);

		// Same photographic tiles + theme-colored overlays as the real
		// OpsBuilder map, so this preview reads as "the actual tool." The
		// container's aspect ratio is matched to Auroa's (see Home.jsx) so
		// fitBounds sits naturally with a little ocean/cloud padding, the
		// same way it does in the real tool — no crop/zoom hack needed.
		L.tileLayer(cfg.tileUrl, {
			tileSize: 256,
			minZoom: 0,
			maxZoom: cfg.native,
			minNativeZoom: 0,
			maxNativeZoom: cfg.native,
			noWrap: true,
			bounds,
			errorTileUrl: cfg.tileUrl.replace("{z}/{y}/{x}.webp", "blank.png"),
		}).addTo(map);

		map.fitBounds(bounds);

		Object.values(PROVINCE).forEach((r) => {
			if ((r.map || "auroa") !== "auroa" || !r.polygon || r.polygon.length < 3)
				return;
			L.polygon(
				r.polygon.map(([y, x]) => px2ll(y, x)),
				{
					interactive: false,
					color: THEME_LINES,
					weight: 2,
					fillColor: THEME_LINES,
					fillOpacity: 0.12,
				},
			).addTo(map);
		});

		// Location dots — decorative only (non-interactive), same styling as
		// the real OpsCreator map so this preview reads as "the actual tool,"
		// not an abstract stand-in.
		Object.values(AUROA).forEach((group) => {
			if ((group.map || "auroa") !== "auroa") return;
			(group.locations || []).forEach((loc) => {
				const c = loc.mapCoordinates || loc.coordinates;
				if (!c) return;
				L.circleMarker(px2ll(c[0], c[1]), {
					interactive: false,
					radius: 4,
					color: THEME_BLK,
					weight: 1,
					fillColor: THEME_BLK,
					fillOpacity: 0.5,
				}).addTo(map);
			});
		});

		// The card's real size isn't always settled on this first tick (same
		// issue IslandMap.jsx hits) — ResizeObserver always fires once with
		// the current size right after observe(), so this alone covers the
		// initial settle without racing a separate requestAnimationFrame.
		const resizeObserver = new ResizeObserver(() => {
			map.invalidateSize();
			map.fitBounds(bounds, { animate: false });
		});
		resizeObserver.observe(ref.current);

		return () => {
			resizeObserver.disconnect();
			map.remove();
		};
	}, []);

	return (
		<div
			ref={ref}
			className='absolute inset-0'
			style={{ width: "100%", height: "100%", background: "transparent" }}
		/>
	);
}
