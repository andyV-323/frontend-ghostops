import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLocationCrosshairs } from "@fortawesome/free-solid-svg-icons";
import {
	OBJECTIVE_TYPES,
	PERSON_TARGET_TYPES,
	VEHICLE_TARGET_TYPES,
	INFIL_EXFIL_TYPES,
} from "@/utils/missionSchema";
import { GARAGE } from "@/config/garage";
import { Field, SectionHeader, IconBtn, secondaryBtnCls, cls } from "@/components/opsui";
import { getProvinceDisplayName, getBiome } from "@/myMap/regionLink";

const KIND_TITLE = {
	infil: "Insertion",
	exfil: "Extraction",
	base: "Base",
	objective: "Objective",
	rally: "Rally Point",
};

function LocationSummary({ step }) {
	const loc = step.data?.loc;
	return (
		<div className='flex flex-col gap-0.5 text-xs text-fontz/60'>
			<span>
				Location:{" "}
				<span className='text-fontz'>
					{step.data?.locationId || <span className='italic'>none</span>}
				</span>
			</span>
			{loc?.group && (
				<span>
					Province: {getProvinceDisplayName(loc.group)} · Biome:{" "}
					{getBiome(loc.group)}
				</span>
			)}
			{step.data?.locationId && !loc?.coords && (
				<span className='text-amber-500/70'>Not placed on map</span>
			)}
		</div>
	);
}

export default function StepEditor({ step, onChangeData, onRemove, onArmReplace }) {
	if (!step) {
		return (
			<div className='flex flex-col gap-2'>
				<SectionHeader title='Step Editor' />
				<p className='text-sm text-fontz/50 italic'>
					Select a step from the phase list, or click the map to place a
					new one.
				</p>
			</div>
		);
	}

	const { kind, data } = step;
	const isPersonType = kind === "objective" && PERSON_TARGET_TYPES.has(data.type);
	const isVehicleType = kind === "objective" && VEHICLE_TARGET_TYPES.has(data.type);

	return (
		<div className='flex flex-col gap-3'>
			<div className='flex items-center justify-between'>
				<SectionHeader title={`${KIND_TITLE[kind]} — ${step.label}`} />
				{onRemove && (
					<IconBtn
						onClick={onRemove}
						danger
						title='Remove'>
						Remove
					</IconBtn>
				)}
			</div>

			<LocationSummary step={step} />

			<button
				type='button'
				onClick={onArmReplace}
				className={cls(secondaryBtnCls, "self-start flex items-center gap-2")}>
				<FontAwesomeIcon icon={faLocationCrosshairs} /> Re-place on map
			</button>

			{(kind === "infil" || kind === "exfil") && (
				<Field label='Type'>
					<select
						className='form'
						value={data.type}
						onChange={(e) => onChangeData({ type: e.target.value })}>
						{INFIL_EXFIL_TYPES.map((t) => (
							<option
								key={t}
								value={t}>
								{t}
							</option>
						))}
					</select>
				</Field>
			)}

			{kind === "objective" && (
				<>
					<Field label='Type'>
						<select
							className='form'
							value={data.type}
							onChange={(e) => onChangeData({ type: e.target.value })}>
							{OBJECTIVE_TYPES.map((t) => (
								<option
									key={t}
									value={t}>
									{t}
								</option>
							))}
						</select>
					</Field>

					{isPersonType && (
						<Field label='Target Name'>
							<input
								className='form'
								value={data.targetId}
								onChange={(e) => onChangeData({ targetId: e.target.value })}
								placeholder='Name or callsign'
							/>
						</Field>
					)}

					{isVehicleType && (
						<Field label='Vehicle'>
							<select
								className='form'
								value={data.targetId}
								onChange={(e) => onChangeData({ targetId: e.target.value })}>
								<option value=''>— Select Vehicle —</option>
								{GARAGE.map((v) => (
									<option
										key={v.name}
										value={v.name}>
										{v.name}
									</option>
								))}
							</select>
						</Field>
					)}

					{!isPersonType && !isVehicleType && (
						<Field label='Target'>
							<input
								className='form'
								value={data.targetId}
								onChange={(e) =>
									onChangeData({
										targetId: e.target.value,
										locationId: e.target.value,
									})
								}
								placeholder='Location or landmark'
							/>
						</Field>
					)}
				</>
			)}

			<Field label='Note'>
				<input
					className='form'
					value={data.note}
					onChange={(e) => onChangeData({ note: e.target.value })}
					placeholder='Optional note'
				/>
			</Field>
		</div>
	);
}
