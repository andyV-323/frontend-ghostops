import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPencil, faRotate } from "@fortawesome/free-solid-svg-icons";
import {
	generateMissionName,
	generateMissionNames,
} from "@/utils/GenerateMissionName";
import {
	PLATFORMS,
	WORLDS,
	DIFFICULTIES,
	TIMES_OF_DAY,
} from "@/utils/missionSchema";
import { cls, Field, SectionHeader, chipCls, chipActiveCls, chipInactiveCls } from "@/components/opsui";

export default function MissionMetaPanel({ meta, onUpdateMeta }) {
	const [nameEditing, setNameEditing] = useState(false);
	const [nameSuggestions, setNameSuggestions] = useState(() =>
		generateMissionNames(3),
	);

	return (
		<div className='flex flex-col gap-4'>
			<SectionHeader title='Mission Details' />

			<div className='flex gap-1.5'>
				{["mission", "challenge"].map((k) => (
					<button
						key={k}
						type='button'
						onClick={() => onUpdateMeta("kind", k)}
						className={cls(
							chipCls,
							(meta.kind ?? "mission") === k ?
								chipActiveCls
							:	chipInactiveCls,
						)}>
						{k}
					</button>
				))}
			</div>

			<div className='flex flex-col gap-2'>
				<span className='text-sm font-medium text-gray-400'>
					{meta.kind === "challenge" ? "Challenge Name" : "Mission Name"}{" "}
					<span className='text-red-500'>*</span>
				</span>

				{nameEditing ?
					<div className='flex gap-2'>
						<input
							autoFocus
							type='text'
							value={meta.name}
							maxLength={48}
							placeholder='OPERATION ...'
							onChange={(e) => onUpdateMeta("name", e.target.value.toUpperCase())}
							onKeyDown={(e) => {
								if (e.key === "Enter" || e.key === "Escape")
									setNameEditing(false);
							}}
							className='form'
						/>
						<button
							type='button'
							onClick={() => setNameEditing(false)}
							className='text-sm font-medium px-3 py-1.5 rounded-lg border border-lines text-fontz hover:bg-highlight hover:text-white transition-colors'>
							Done
						</button>
					</div>
				:	<div className='flex items-center gap-2 px-3 py-2.5 border border-lines rounded-lg bg-blk/50'>
						<span className='flex-1 text-sm text-fontz truncate'>
							{meta.name || <span className='text-gray-500'>—</span>}
						</span>
						<button
							type='button'
							onClick={() => setNameEditing(true)}
							className='text-lines hover:text-btn transition-colors p-1 shrink-0'>
							<FontAwesomeIcon icon={faPencil} />
						</button>
						<button
							type='button'
							onClick={() => onUpdateMeta("name", generateMissionName())}
							className='text-lines hover:text-btn transition-colors p-1 shrink-0'>
							<FontAwesomeIcon icon={faRotate} />
						</button>
					</div>
				}

				<div className='flex flex-col gap-1.5'>
					<div className='flex items-center justify-between'>
						<span className='block text-sm font-medium text-gray-400 mb-2'>
							Suggestions
						</span>
						<button
							type='button'
							onClick={() => {
								const n = generateMissionNames(3);
								setNameSuggestions(n);
								onUpdateMeta("name", n[0]);
								setNameEditing(false);
							}}
							className='flex items-center gap-1 text-xs font-medium text-lines hover:text-btn transition-colors'>
							<FontAwesomeIcon icon={faRotate} /> Re-roll
						</button>
					</div>
					<div className='flex flex-col gap-1.5'>
						{nameSuggestions.map((n) => (
							<button
								key={n}
								type='button'
								onClick={() => {
									onUpdateMeta("name", n);
									setNameEditing(false);
								}}
								className={cls(
									"text-sm text-left px-3 py-2 rounded-lg border transition-colors",
									meta.name === n ?
										"border-btn bg-btn/10 text-btn"
									:	"border-lines text-fontz/70 hover:border-btn hover:bg-highlight",
								)}>
								{n}
							</button>
						))}
					</div>
				</div>
			</div>

			<Field label='Author'>
				<input
					className='form'
					value={meta.author}
					onChange={(e) => onUpdateMeta("author", e.target.value)}
					placeholder='Callsign or name'
				/>
			</Field>

			<div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
				<Field label='Difficulty'>
					<select
						className='form'
						value={meta.difficulty}
						onChange={(e) => onUpdateMeta("difficulty", e.target.value)}>
						{DIFFICULTIES.map((d) => (
							<option
								key={d}
								value={d}>
								{d}
							</option>
						))}
					</select>
				</Field>
				<Field label='Platform'>
					<select
						className='form'
						value={meta.platform}
						onChange={(e) => onUpdateMeta("platform", e.target.value)}>
						{PLATFORMS.map((p) => (
							<option
								key={p}
								value={p}>
								{p}
							</option>
						))}
					</select>
				</Field>
				<Field label='World Parameters'>
					<select
						className='form'
						value={meta.world}
						onChange={(e) => onUpdateMeta("world", e.target.value)}>
						{WORLDS.map((w) => (
							<option
								key={w}
								value={w}>
								{w}
							</option>
						))}
					</select>
				</Field>
				<Field label='Time of Day'>
					<select
						className='form'
						value={meta.timeOfDay}
						onChange={(e) => onUpdateMeta("timeOfDay", e.target.value)}>
						{TIMES_OF_DAY.map((t) => (
							<option
								key={t}
								value={t}>
								{t}
							</option>
						))}
					</select>
				</Field>
			</div>

			<Field label={meta.kind === "challenge" ? "Briefing / Rules Summary" : "Briefing"}>
				<textarea
					className='form resize-none h-20 leading-relaxed'
					value={meta.sitrep}
					onChange={(e) => onUpdateMeta("sitrep", e.target.value)}
					placeholder='Situation report, mission context...'
				/>
			</Field>
		</div>
	);
}
