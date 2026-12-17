import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
	faChevronUp,
	faChevronDown,
	faTrashCan,
	faPlus,
} from "@fortawesome/free-solid-svg-icons";
import { cls, IconBtn } from "@/components/opsui";
import { getProvinceDisplayName, getBiome } from "@/myMap/regionLink";

function StepRow({ step, active, onClick, onRemove }) {
	const onMap = Boolean(step.data?.loc?.coords);
	return (
		<button
			type='button'
			onClick={onClick}
			className={cls(
				"flex items-center justify-between gap-2 w-full text-left px-2.5 py-1.5 rounded-lg border text-xs transition-colors",
				active ?
					"border-btn bg-btn/10 text-btn"
				:	"border-lines/20 text-fontz/70 hover:border-lines/50 hover:bg-highlight",
			)}>
			<span className='flex items-center gap-1.5 truncate'>
				{step.label}
				{step.data?.locationId && (
					<span className='text-fontz/40 truncate'>
						— {step.data.locationId}
					</span>
				)}
				{!onMap && step.data?.locationId && (
					<span className='shrink-0 font-mono text-[9px] uppercase tracking-wide text-amber-500/70'>
						not on map
					</span>
				)}
			</span>
			{onRemove && (
				<span
					role='button'
					tabIndex={-1}
					onClick={(e) => {
						e.stopPropagation();
						onRemove();
					}}
					className='shrink-0 text-lines/40 hover:text-red-400 transition-colors'>
					<FontAwesomeIcon icon={faTrashCan} />
				</span>
			)}
		</button>
	);
}

export default function PhaseList({
	mission,
	steps,
	activeLegIndex,
	selectedStepId,
	onSetActiveLeg,
	onSelectStep,
	onAddLeg,
	onRemoveLeg,
	onMoveLeg,
	onAddBase,
	onRemoveBase,
	onAddObjective,
	onRemoveObjective,
	onAddRally,
	onRemoveRally,
	onToggleExfil,
}) {
	const legs = mission.legs;

	return (
		<div className='flex flex-col gap-3'>
			<div className='flex items-center justify-between'>
				<span className='text-sm font-semibold text-fontz'>
					Operation Phases
				</span>
				<IconBtn
					onClick={onAddLeg}
					title='Add phase'>
					<FontAwesomeIcon icon={faPlus} /> Phase
				</IconBtn>
			</div>

			{legs.map((leg, legIndex) => {
				const legSteps = steps.filter((s) => s.legIndex === legIndex);
				const active = legIndex === activeLegIndex;
				const displayName =
					leg.provinceId ? getProvinceDisplayName(leg.provinceId) : null;
				const biome = leg.provinceId ? getBiome(leg.provinceId) : null;

				return (
					<div
						key={legIndex}
						className={cls(
							"flex flex-col gap-2 p-2.5 rounded-lg border",
							active ? "border-btn/40 bg-btn/5" : "border-lines/30",
						)}>
						<div className='flex items-center justify-between gap-2'>
							<button
								type='button'
								onClick={() => onSetActiveLeg(legIndex)}
								className='flex flex-col items-start text-left flex-1 min-w-0'>
								<span className='text-sm font-semibold text-fontz'>
									Phase {legIndex + 1}
									{displayName && (
										<span className='font-normal text-fontz/50'>
											{" "}
											— {displayName}
										</span>
									)}
								</span>
								{biome && (
									<span className='font-mono text-[9px] uppercase tracking-widest text-lines/50'>
										{biome}
									</span>
								)}
							</button>
							<div className='flex items-center gap-1 shrink-0'>
								<IconBtn
									onClick={() => onMoveLeg(legIndex, -1)}
									title='Move phase up'>
									<FontAwesomeIcon icon={faChevronUp} />
								</IconBtn>
								<IconBtn
									onClick={() => onMoveLeg(legIndex, 1)}
									title='Move phase down'>
									<FontAwesomeIcon icon={faChevronDown} />
								</IconBtn>
								{legs.length > 1 && (
									<IconBtn
										onClick={() => onRemoveLeg(legIndex)}
										danger
										title='Remove phase'>
										<FontAwesomeIcon icon={faTrashCan} />
									</IconBtn>
								)}
							</div>
						</div>

						<div className='flex flex-col gap-1.5 pl-1'>
							{(() => {
								const infilStep = legSteps.find((s) => s.kind === "infil");
								return (
									infilStep && (
										<StepRow
											step={infilStep}
											active={infilStep.id === selectedStepId}
											onClick={() => {
												onSetActiveLeg(legIndex);
												onSelectStep(infilStep.id);
											}}
										/>
									)
								);
							})()}

							{legSteps
								.filter((s) => s.kind === "rally")
								.map((step) => (
									<StepRow
										key={step.id}
										step={step}
										active={step.id === selectedStepId}
										onClick={() => {
											onSetActiveLeg(legIndex);
											onSelectStep(step.id);
										}}
										onRemove={() => onRemoveRally(legIndex, step.rallyIndex)}
									/>
								))}

							{/* Each Base's own "+ Objective" lives right under its
							    objectives, so adding one unambiguously targets
							    that base — no more guessing from "last base". */}
							{leg.bases.map((_, baseIndex) => {
								const baseStep = legSteps.find(
									(s) => s.kind === "base" && s.baseIndex === baseIndex,
								);
								const objSteps = legSteps.filter(
									(s) => s.kind === "objective" && s.baseIndex === baseIndex,
								);
								return (
									<div
										key={baseIndex}
										className='flex flex-col gap-1'>
										{baseStep && (
											<StepRow
												step={baseStep}
												active={baseStep.id === selectedStepId}
												onClick={() => {
													onSetActiveLeg(legIndex);
													onSelectStep(baseStep.id);
												}}
												onRemove={() => onRemoveBase(legIndex, baseIndex)}
											/>
										)}
										<div className='flex flex-col gap-1 pl-4'>
											{objSteps.map((step) => (
												<StepRow
													key={step.id}
													step={step}
													active={step.id === selectedStepId}
													onClick={() => {
														onSetActiveLeg(legIndex);
														onSelectStep(step.id);
													}}
													onRemove={() =>
														onRemoveObjective(legIndex, baseIndex, step.objIndex)
													}
												/>
											))}
											<IconBtn onClick={() => onAddObjective(legIndex, baseIndex)}>
												<FontAwesomeIcon icon={faPlus} /> Objective
											</IconBtn>
										</div>
									</div>
								);
							})}

							{(() => {
								const exfilStep = legSteps.find((s) => s.kind === "exfil");
								return (
									exfilStep && (
										<StepRow
											step={exfilStep}
											active={exfilStep.id === selectedStepId}
											onClick={() => {
												onSetActiveLeg(legIndex);
												onSelectStep(exfilStep.id);
											}}
										/>
									)
								);
							})()}
						</div>

						<div className='flex items-center gap-1.5 flex-wrap'>
							<IconBtn onClick={() => onAddBase(legIndex)}>+ Base</IconBtn>
							<IconBtn onClick={() => onAddRally(legIndex)}>+ Rally Point</IconBtn>
							<IconBtn onClick={() => onToggleExfil(legIndex)}>
								{leg.exfil ? "Remove Extraction" : "+ Extraction"}
							</IconBtn>
						</div>
					</div>
				);
			})}
		</div>
	);
}
