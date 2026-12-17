import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
	faPencil,
	faRotate,
	faFloppyDisk,
	faFolderOpen,
	faFileImport,
	faFileExport,
	faTrashCan,
	faLink,
	faCheck,
} from "@fortawesome/free-solid-svg-icons";
import { generateMissionName } from "@/utils/GenerateMissionName";
import {
	defaultMission,
	defaultLeg,
	defaultBase,
	defaultObjective,
	defaultExfil,
	defaultRally,
	migrate,
} from "@/utils/missionSchema";
import { encodeMission, decodeMission } from "@/utils/missionCodec";
import { cls, slugify } from "@/components/opsui";
import { flattenSteps, parseStepId } from "@/myMap/useMissionMarkers";
import MapWorkspace from "@/components/opscreator/MapWorkspace";
import PhaseList from "@/components/opscreator/PhaseList";
import StepEditor from "@/components/opscreator/StepEditor";
import MissionMetaPanel from "@/components/opscreator/MissionMetaPanel";
import RestrictionsPanel from "@/components/opscreator/RestrictionsPanel";
import LocationSearch from "@/components/opscreator/LocationSearch";
import ConfirmDialog from "@/components/ConfirmDialog";
import Alert from "@/components/Alert";
import { useConfirmDialog, useAlert } from "@/hooks";

const DRAFT_KEY = "ghostops_creator_draft";
const SAVES_KEY = "ghostops_ops_saves"; // shared library with OpsBuilder

function readSaves() {
	try {
		return JSON.parse(localStorage.getItem(SAVES_KEY) || "{}");
	} catch {
		return {};
	}
}

async function shortenLink(url, alias) {
	try {
		const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/shorten`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ url, alias }),
		});
		if (!res.ok) return null;
		const data = await res.json();
		return data?.shortUrl || null;
	} catch {
		return null;
	}
}

// ── immutable path helpers ─────────────────────────────────────────────
function updateLegAt(mission, legIndex, updater) {
	return {
		...mission,
		legs: mission.legs.map((l, i) => (i === legIndex ? updater(l) : l)),
	};
}
function updateBaseAt(leg, baseIndex, updater) {
	return {
		...leg,
		bases: leg.bases.map((b, i) => (i === baseIndex ? updater(b) : b)),
	};
}
function updateObjectiveAt(base, objIndex, updater) {
	return {
		...base,
		objectives: base.objectives.map((o, i) => (i === objIndex ? updater(o) : o)),
	};
}

function applyStepPatch(mission, step, patch) {
	const { legIndex, kind, baseIndex, objIndex } = step;
	return updateLegAt(mission, legIndex, (leg) => {
		if (kind === "infil") return { ...leg, infil: { ...leg.infil, ...patch } };
		if (kind === "exfil") return { ...leg, exfil: { ...leg.exfil, ...patch } };
		if (kind === "base") return updateBaseAt(leg, baseIndex, (b) => ({ ...b, ...patch }));
		return updateBaseAt(leg, baseIndex, (b) =>
			updateObjectiveAt(b, objIndex, (o) => ({ ...o, ...patch })),
		);
	});
}

// loc is present for a click on a predefined location dot; absent for a raw
// click on empty map space (coords still locate it, just with no name).
function locPayload(coords, loc, groupKey, island) {
	return {
		locationId: loc?.name ?? null,
		loc: {
			island,
			group: groupKey ?? null,
			coords: loc?.mapCoordinates ?? coords,
			type: loc?.type ?? null,
		},
	};
}

export default function OpsCreatorPage() {
	const [mission, setMission] = useState(() => {
		try {
			const saved = localStorage.getItem(DRAFT_KEY);
			if (saved) return decodeMission(saved) ?? defaultMission();
		} catch {}
		return defaultMission();
	});
	const [island, setIsland] = useState("auroa");
	const [activeLegIndex, setActiveLegIndex] = useState(0);
	const [selectedStepId, setSelectedStepId] = useState(null);
	// Set only via "re-place on map" — when set, the next map click overwrites
	// this step's location instead of opening the create-new popup menu.
	const [replaceTargetId, setReplaceTargetId] = useState(null);
	const [flyToTarget, setFlyToTarget] = useState(null);

	const [saves, setSaves] = useState(readSaves);
	const [copied, setCopied] = useState(false);
	const [shortening, setShortening] = useState(false);
	const [saveLabel, setSaveLabel] = useState("Save");
	const [showSavesMenu, setShowSavesMenu] = useState(false);
	const [headerNameEditing, setHeaderNameEditing] = useState(false);

	const { isOpen: isClearOpen, openDialog: openClearDialog, closeDialog: closeClearDialog, confirmAction: confirmClear } = useConfirmDialog();
	const { alert, showAlert, hideAlert } = useAlert();

	useEffect(() => {
		if (!mission.meta.name) updateMeta("name", generateMissionName());
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useEffect(() => {
		localStorage.setItem(DRAFT_KEY, encodeMission(mission));
	}, [mission]);

	const steps = flattenSteps(mission);
	const selectedStep = steps.find((s) => s.id === selectedStepId) ?? null;

	function updateMeta(field, value) {
		setMission((m) => ({ ...m, meta: { ...m.meta, [field]: value } }));
	}

	// ── phase actions ──────────────────────────────────────────────────
	function addLeg() {
		if (mission.legs.length >= 8) return;
		const newIndex = mission.legs.length;
		setMission({ ...mission, legs: [...mission.legs, defaultLeg()] });
		setActiveLegIndex(newIndex);
		setSelectedStepId(null);
	}
	function removeLeg(i) {
		if (mission.legs.length <= 1) return;
		const legs = mission.legs.filter((_, idx) => idx !== i);
		setMission({ ...mission, legs });
		setActiveLegIndex((prev) => Math.min(prev, legs.length - 1));
		setSelectedStepId(null);
	}
	function moveLeg(i, dir) {
		const j = i + dir;
		if (j < 0 || j >= mission.legs.length) return;
		const legs = [...mission.legs];
		[legs[i], legs[j]] = [legs[j], legs[i]];
		setMission({ ...mission, legs });
		setActiveLegIndex((prev) => (prev === i ? j : prev === j ? i : prev));
	}

	// ── base / objective actions ──────────────────────────────────────
	function addBase(legIndex) {
		const leg = mission.legs[legIndex];
		const newIndex = leg.bases.length;
		setMission(
			updateLegAt(mission, legIndex, (l) => ({ ...l, bases: [...l.bases, defaultBase()] })),
		);
		setActiveLegIndex(legIndex);
		setSelectedStepId(`${legIndex}:b${newIndex}`);
	}
	function removeBase(legIndex, baseIndex) {
		const leg = mission.legs[legIndex];
		if (leg.bases.length <= 1) return;
		setMission(
			updateLegAt(mission, legIndex, (l) => ({
				...l,
				bases: l.bases.filter((_, idx) => idx !== baseIndex),
			})),
		);
		setSelectedStepId(null);
	}
	function addRally(legIndex) {
		const leg = mission.legs[legIndex];
		const newIndex = leg.rallyPoints.length;
		setMission(
			updateLegAt(mission, legIndex, (l) => ({
				...l,
				rallyPoints: [...l.rallyPoints, defaultRally()],
			})),
		);
		setActiveLegIndex(legIndex);
		setSelectedStepId(`${legIndex}:r${newIndex}`);
	}
	function removeRally(legIndex, rallyIndex) {
		setMission(
			updateLegAt(mission, legIndex, (l) => ({
				...l,
				rallyPoints: l.rallyPoints.filter((_, idx) => idx !== rallyIndex),
			})),
		);
		setSelectedStepId(null);
	}
	function addObjective(legIndex, baseIndex) {
		if (baseIndex < 0) return;
		const leg = mission.legs[legIndex];
		const newIndex = leg.bases[baseIndex].objectives.length;
		setMission(
			updateLegAt(mission, legIndex, (l) =>
				updateBaseAt(l, baseIndex, (b) => ({
					...b,
					objectives: [...b.objectives, defaultObjective()],
				})),
			),
		);
		setActiveLegIndex(legIndex);
		setSelectedStepId(`${legIndex}:b${baseIndex}o${newIndex}`);
	}
	function removeObjective(legIndex, baseIndex, objIndex) {
		setMission(
			updateLegAt(mission, legIndex, (l) =>
				updateBaseAt(l, baseIndex, (b) => ({
					...b,
					objectives: b.objectives.filter((_, idx) => idx !== objIndex),
				})),
			),
		);
		setSelectedStepId(null);
	}
	function toggleExfil(legIndex) {
		setMission(
			updateLegAt(mission, legIndex, (l) => ({
				...l,
				exfil: l.exfil ? null : defaultExfil(),
			})),
		);
		setSelectedStepId(null);
	}

	// ── step editing ───────────────────────────────────────────────────
	function handleChangeStepData(patch) {
		if (!selectedStep) return;
		setMission(applyStepPatch(mission, selectedStep, patch));
	}
	function handleRemoveSelectedStep() {
		if (!selectedStep) return;
		if (selectedStep.kind === "base") removeBase(selectedStep.legIndex, selectedStep.baseIndex);
		else if (selectedStep.kind === "objective")
			removeObjective(selectedStep.legIndex, selectedStep.baseIndex, selectedStep.objIndex);
		else if (selectedStep.kind === "rally")
			removeRally(selectedStep.legIndex, selectedStep.rallyIndex);
	}
	function handleArmReplace() {
		if (!selectedStep) return;
		setActiveLegIndex(selectedStep.legIndex);
		setReplaceTargetId(selectedStep.id);
	}

	// ── map placement ──────────────────────────────────────────────────
	// Called by MapWorkspace with the resolved choice from the click popup
	// (or, when replaceTargetId is set, resolved immediately with no popup —
	// see MapWorkspace's REPLACE_KIND mapping).
	function handlePlace({ kind, coords, loc, groupKey, missionType }) {
		const legIndex = activeLegIndex;
		const leg = mission.legs[legIndex];
		const payload = locPayload(coords, loc, groupKey, island);
		const replaceSel = replaceTargetId ? parseStepId(replaceTargetId) : null;
		const replaceInLeg = replaceSel && replaceSel.legIndex === legIndex ? replaceSel : null;

		let nextMission;
		let nextSelected;

		if (kind === "insertion") {
			nextMission = updateLegAt(mission, legIndex, (l) => ({
				...l,
				infil: { ...l.infil, ...payload },
			}));
			nextSelected = `${legIndex}:infil`;
		} else if (kind === "extraction") {
			nextMission = updateLegAt(mission, legIndex, (l) => ({
				...l,
				exfil: { ...(l.exfil ?? defaultExfil()), ...payload },
			}));
			nextSelected = `${legIndex}:exfil`;
		} else if (kind === "rally") {
			if (replaceInLeg?.kind === "rally") {
				nextMission = updateLegAt(mission, legIndex, (l) => ({
					...l,
					rallyPoints: l.rallyPoints.map((r, i) =>
						i === replaceInLeg.rallyIndex ? { ...r, ...payload } : r,
					),
				}));
				nextSelected = `${legIndex}:r${replaceInLeg.rallyIndex}`;
			} else {
				const newIndex = leg.rallyPoints.length;
				nextMission = updateLegAt(mission, legIndex, (l) => ({
					...l,
					rallyPoints: [...l.rallyPoints, { ...defaultRally(), ...payload }],
				}));
				nextSelected = `${legIndex}:r${newIndex}`;
			}
		} else if (kind === "mission") {
			// Always creates a fresh Base + its first Objective — adding more
			// objectives to that same Base afterward happens via PhaseList's
			// per-base "+ Objective", not by clicking the map again.
			const newBaseIndex = leg.bases.length;
			nextMission = updateLegAt(mission, legIndex, (l) => ({
				...l,
				bases: [
					...l.bases,
					{
						...defaultBase(),
						...payload,
						objectives: [{ ...defaultObjective(), type: missionType }],
					},
				],
			}));
			nextSelected = `${legIndex}:b${newBaseIndex}o0`;
		} else if (kind === "base" && replaceInLeg?.kind === "base") {
			nextMission = updateLegAt(mission, legIndex, (l) =>
				updateBaseAt(l, replaceInLeg.baseIndex, (b) => ({ ...b, ...payload })),
			);
			nextSelected = `${legIndex}:b${replaceInLeg.baseIndex}`;
		} else if (kind === "objective" && replaceInLeg?.kind === "objective") {
			nextMission = updateLegAt(mission, legIndex, (l) =>
				updateBaseAt(l, replaceInLeg.baseIndex, (b) =>
					updateObjectiveAt(b, replaceInLeg.objIndex, (o) => ({ ...o, ...payload })),
				),
			);
			nextSelected = `${legIndex}:b${replaceInLeg.baseIndex}o${replaceInLeg.objIndex}`;
		} else {
			return;
		}

		nextMission = updateLegAt(nextMission, legIndex, (l) =>
			l.provinceId || !groupKey ? l : { ...l, provinceId: groupKey },
		);

		setMission(nextMission);
		setSelectedStepId(nextSelected);
		setReplaceTargetId(null);
	}

	// Search only navigates — there's no "armed mode" to place into anymore,
	// so flying to the result and then clicking it on the map (which opens
	// the normal popup menu) is the one placement path.
	function handleSearchSelect(loc, groupKey, resultIsland) {
		if (resultIsland !== island) setIsland(resultIsland);
		setFlyToTarget({ coords: loc.mapCoordinates });
	}

	// ── save / load / share ───────────────────────────────────────────
	function handleSave() {
		const name = mission.meta.name?.trim() || "Untitled";
		const updated = { ...saves, [name]: mission };
		localStorage.setItem(SAVES_KEY, JSON.stringify(updated));
		setSaves(updated);
		setSaveLabel("Saved!");
		setTimeout(() => setSaveLabel("Save"), 2000);
	}
	function handleLoad(name) {
		const m = saves[name];
		if (m) {
			setMission(migrate(m));
			setActiveLegIndex(0);
			setSelectedStepId(null);
			setReplaceTargetId(null);
		}
		setShowSavesMenu(false);
	}
	function handleDeleteSave(name) {
		const updated = { ...saves };
		delete updated[name];
		localStorage.setItem(SAVES_KEY, JSON.stringify(updated));
		setSaves(updated);
	}
	async function copyLink() {
		const encoded = encodeMission(mission);
		const slug = slugify(mission.meta.name);
		const url = `${window.location.origin}/ops/reader/${slug}#${encoded}`;
		setShortening(true);
		const shortUrl = await shortenLink(url, slug);
		setShortening(false);
		navigator.clipboard.writeText(shortUrl || url).then(() => {
			setCopied(true);
			setTimeout(() => setCopied(false), 2500);
		});
	}
	function exportJSON() {
		const blob = new Blob([JSON.stringify(mission, null, 2)], {
			type: "application/json",
		});
		const a = document.createElement("a");
		a.href = URL.createObjectURL(blob);
		a.download = `${(mission.meta.name || "mission").replace(/\s+/g, "_").toLowerCase()}.json`;
		a.click();
		URL.revokeObjectURL(a.href);
	}
	function importJSON(e) {
		const file = e.target.files?.[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = (ev) => {
			try {
				const parsed = JSON.parse(ev.target.result);
				setMission(migrate(parsed));
				setActiveLegIndex(0);
				setSelectedStepId(null);
				setReplaceTargetId(null);
			} catch {
				showAlert({ text: "Invalid mission file.", type: "danger" });
				setTimeout(hideAlert, 5000);
			}
		};
		reader.readAsText(file);
		e.target.value = "";
	}
	function clearDraft() {
		openClearDialog(() => {
			localStorage.removeItem(DRAFT_KEY);
			setMission(defaultMission());
			setActiveLegIndex(0);
			setSelectedStepId(null);
			setReplaceTargetId(null);
		});
	}

	const savedNames = Object.keys(saves);

	return (
		<div className='relative min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-blk text-fontz pb-24'>
			{alert.show && <Alert {...alert} />}
			{/* Header */}
			<div className='shrink-0 flex flex-wrap items-center gap-3 px-4 py-3 border-b border-lines/30 bg-blk sticky top-0 z-20'>
				<Link
					to='/'
					className='flex items-center gap-2 hover:opacity-80 transition-opacity shrink-0'>
					<img
						src='/icons/GhostOpsAI.svg'
						alt='GhostOpsAI'
						className='h-7 w-auto'
					/>
					<img
						src='/icons/OpsBuilder.svg'
						alt='Ops Builder'
						className='h-7 w-auto'
					/>
				</Link>

				<div className='flex items-center gap-2 flex-1 min-w-[200px]'>
					{headerNameEditing ?
						<input
							autoFocus
							type='text'
							value={mission.meta.name}
							maxLength={48}
							onChange={(e) => updateMeta("name", e.target.value.toUpperCase())}
							onKeyDown={(e) => {
								if (e.key === "Enter" || e.key === "Escape")
									setHeaderNameEditing(false);
							}}
							className='form max-w-xs'
						/>
					:	<button
							type='button'
							onClick={() => setHeaderNameEditing(true)}
							className='flex items-center gap-1.5 text-sm font-semibold text-fontz truncate hover:text-btn transition-colors'>
							{mission.meta.name || "Untitled Operation"}
							<FontAwesomeIcon
								icon={faPencil}
								className='text-[10px] text-lines/50'
							/>
						</button>
					}
					<button
						type='button'
						onClick={() => updateMeta("name", generateMissionName())}
						title='Re-roll name'
						className='text-lines/50 hover:text-btn transition-colors p-1'>
						<FontAwesomeIcon icon={faRotate} />
					</button>
				</div>

				<div className='flex gap-1.5 shrink-0'>
					{["auroa", "golem"].map((isl) => (
						<button
							key={isl}
							type='button'
							onClick={() => setIsland(isl)}
							className={cls(
								"text-xs font-mono uppercase tracking-widest px-3 py-1.5 rounded-lg border transition-colors",
								island === isl ?
									"border-btn bg-btn/10 text-btn"
								:	"border-lines/30 text-fontz/60 hover:border-lines hover:text-fontz",
							)}>
							{isl}
						</button>
					))}
				</div>
			</div>

			{/* Map + sidebar */}
			<div className='flex flex-col lg:flex-row flex-1 lg:min-h-0'>
				<div className='h-[55vh] lg:h-auto lg:flex-1 shrink-0 relative border-b lg:border-b-0 lg:border-r border-lines/30'>
					<MapWorkspace
						island={island}
						mission={mission}
						selectedStepId={selectedStepId}
						replaceTargetId={replaceTargetId}
						flyToTarget={flyToTarget}
						onPlace={handlePlace}
						onSelectStep={setSelectedStepId}
						onCancelReplace={() => setReplaceTargetId(null)}
					/>
				</div>

				<div className='lg:w-[420px] lg:shrink-0 lg:overflow-y-auto flex flex-col gap-8 p-4'>
					<LocationSearch onSelect={handleSearchSelect} />

					<PhaseList
						mission={mission}
						steps={steps}
						activeLegIndex={activeLegIndex}
						selectedStepId={selectedStepId}
						onSetActiveLeg={setActiveLegIndex}
						onSelectStep={setSelectedStepId}
						onAddLeg={addLeg}
						onRemoveLeg={removeLeg}
						onMoveLeg={moveLeg}
						onAddBase={addBase}
						onRemoveBase={removeBase}
						onAddObjective={addObjective}
						onRemoveObjective={removeObjective}
						onAddRally={addRally}
						onRemoveRally={removeRally}
						onToggleExfil={toggleExfil}
					/>

					<StepEditor
						step={selectedStep}
						onChangeData={handleChangeStepData}
						onRemove={
							selectedStep?.kind === "base" ||
							selectedStep?.kind === "objective" ||
							selectedStep?.kind === "rally" ?
								handleRemoveSelectedStep
							:	null
						}
						onArmReplace={handleArmReplace}
					/>

					<MissionMetaPanel
						meta={mission.meta}
						onUpdateMeta={updateMeta}
					/>

					<RestrictionsPanel
						mission={mission}
						setMission={setMission}
					/>
				</div>
			</div>

			{/* Sticky footer */}
			<div className='fixed bottom-0 left-0 right-0 bg-blk border-t border-lines/30 z-50'>
				{showSavesMenu && (
					<div className='border-b border-lines/30 px-4 py-3 max-w-4xl mx-auto'>
						{savedNames.length === 0 ?
							<p className='text-sm text-gray-400'>No saved missions yet.</p>
						:	<div className='flex flex-col gap-1.5 max-h-40 overflow-y-auto'>
								{savedNames.map((name) => (
									<div
										key={name}
										className='flex items-center justify-between gap-3'>
										<span className='text-sm text-fontz truncate'>{name}</span>
										<div className='flex items-center gap-1.5 shrink-0'>
											<button
												type='button'
												onClick={() => handleLoad(name)}
												className='text-xs font-medium px-2.5 py-1 rounded-lg border border-lines text-fontz/70 hover:border-btn hover:text-btn transition-colors'>
												Load
											</button>
											<button
												type='button'
												onClick={() => handleDeleteSave(name)}
												className='text-xs font-medium px-2.5 py-1 rounded-lg border border-red-900/50 text-red-400 hover:bg-red-900/20 transition-colors'>
												Delete
											</button>
										</div>
									</div>
								))}
							</div>
						}
					</div>
				)}

				<div className='max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-2 flex-wrap'>
					<div className='flex items-center gap-1.5 sm:gap-2 flex-wrap'>
						<button
							type='button'
							onClick={handleSave}
							title={saveLabel}
							className={cls(
								"flex items-center gap-1.5",
								saveLabel === "Saved!" ?
									"text-sm font-medium px-2.5 sm:px-3 py-1.5 rounded-lg border border-btn bg-btn/10 text-btn"
								:	"text-sm font-medium px-3 py-1.5 rounded-lg border border-lines text-fontz hover:bg-highlight hover:text-white transition-colors",
							)}>
							<FontAwesomeIcon
								icon={saveLabel === "Saved!" ? faCheck : faFloppyDisk}
							/>
							<span className='hidden sm:inline'>{saveLabel}</span>
						</button>
						<button
							type='button'
							onClick={() => setShowSavesMenu((v) => !v)}
							title='Saved missions'
							className={cls(
								"text-sm font-medium px-2.5 sm:px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1.5",
								showSavesMenu ?
									"border-lines/60 text-fontz"
								:	"border-lines/30 text-gray-400 hover:border-lines hover:text-fontz",
							)}>
							<FontAwesomeIcon icon={faFolderOpen} />
							<span className='hidden sm:inline'>
								Saved {savedNames.length > 0 ? `(${savedNames.length})` : ""}
							</span>
							{savedNames.length > 0 && (
								<span className='sm:hidden text-xs'>{savedNames.length}</span>
							)}
							<span className='text-xs'>{showSavesMenu ? "▾" : "▸"}</span>
						</button>

						<span className='w-px h-5 bg-lines/30 mx-1 hidden sm:block' />

						<input
							id='ops-creator-import'
							type='file'
							accept='.json'
							className='hidden'
							onChange={importJSON}
						/>
						<label
							htmlFor='ops-creator-import'
							title='Import'
							className='cursor-pointer text-sm font-medium px-2.5 sm:px-3 py-1.5 rounded-lg border border-lines/30 text-gray-400 hover:border-lines hover:text-fontz transition-colors flex items-center gap-1.5'>
							<FontAwesomeIcon icon={faFileImport} />
							<span className='hidden sm:inline'>Import</span>
						</label>
						<button
							type='button'
							onClick={exportJSON}
							title='Export'
							className='text-sm font-medium px-2.5 sm:px-3 py-1.5 rounded-lg border border-lines/30 text-gray-400 hover:border-lines hover:text-fontz transition-colors flex items-center gap-1.5'>
							<FontAwesomeIcon icon={faFileExport} />
							<span className='hidden sm:inline'>Export</span>
						</button>
						<button
							type='button'
							onClick={clearDraft}
							title='Clear'
							className='text-sm font-medium px-2.5 sm:px-3 py-1.5 rounded-lg border border-lines/30 text-gray-500 hover:border-red-900/50 hover:text-red-400 transition-colors flex items-center gap-1.5'>
							<FontAwesomeIcon icon={faTrashCan} />
							<span className='hidden sm:inline'>Clear</span>
						</button>
					</div>

					<button
						type='button'
						onClick={copyLink}
						disabled={shortening}
						title='Copy Mission Link'
						className={cls(
							copied ? "btn" : "btn opacity-90",
							"flex items-center gap-2 disabled:opacity-60 disabled:cursor-wait",
						)}>
						<FontAwesomeIcon icon={copied ? faCheck : faLink} />
						<span className='hidden sm:inline'>
							{shortening ? "Shortening…"
							: copied ? "Link Copied!"
							: "Copy Mission Link"}
						</span>
						<span className='sm:hidden'>
							{shortening ? "…" : copied ? "Copied!" : "Copy Link"}
						</span>
					</button>
				</div>
			</div>

			<ConfirmDialog
				isOpen={isClearOpen}
				closeDialog={closeClearDialog}
				confirmAction={confirmClear}
				title='Clear Draft'
				description='This clears the current draft and starts a brand new mission.'
				message='This cannot be undone — export first if you want to keep a copy.'
			/>
		</div>
	);
}
