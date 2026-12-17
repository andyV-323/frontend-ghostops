import { useCallback } from "react";
import { ROE_RULES, LOADOUT_MODES, LIST_MODES, MODS } from "@/utils/missionSchema";
import { ITEMS } from "@/config/items";
import { PERKS } from "@/config/perks";
import { GARAGE } from "@/config/garage";
import {
	cls,
	Field,
	SectionHeader,
	CheckGrid,
	WeaponSlotPicker,
} from "@/components/opsui";

export default function RestrictionsPanel({ mission, setMission }) {
	const { roe, restrictions, meta } = mission;

	const updateROERule = useCallback(
		(id) => {
			setMission((m) => {
				const rules =
					m.roe.rules.includes(id) ?
						m.roe.rules.filter((r) => r !== id)
					:	[...m.roe.rules, id];
				return { ...m, roe: { ...m.roe, rules } };
			});
		},
		[setMission],
	);

	const updateROECustom = useCallback(
		(text) => setMission((m) => ({ ...m, roe: { ...m.roe, custom: text } })),
		[setMission],
	);

	const updateLoadout = useCallback(
		(slot, value) => {
			setMission((m) => ({
				...m,
				restrictions: {
					...m.restrictions,
					loadout: { ...m.restrictions.loadout, [slot]: value },
				},
			}));
		},
		[setMission],
	);

	const updateLoadoutMode = useCallback(
		(mode) => {
			setMission((m) => ({
				...m,
				restrictions: {
					...m.restrictions,
					loadout: { ...m.restrictions.loadout, mode },
				},
			}));
		},
		[setMission],
	);

	const updateListSection = useCallback(
		(section, patch) => {
			setMission((m) => ({
				...m,
				restrictions: {
					...m.restrictions,
					[section]: { ...m.restrictions[section], ...patch },
				},
			}));
		},
		[setMission],
	);

	const toggleListItem = useCallback(
		(section, name) => {
			setMission((m) => {
				const list = m.restrictions[section].list ?? [];
				const next =
					list.includes(name) ?
						list.filter((n) => n !== name)
					:	[...list, name];
				return {
					...m,
					restrictions: {
						...m.restrictions,
						[section]: { ...m.restrictions[section], list: next },
					},
				};
			});
		},
		[setMission],
	);

	return (
		<div className='flex flex-col gap-6'>
			{/* ROE */}
			<div className='flex flex-col gap-4'>
				<SectionHeader title='Rules of Engagement' />
				<div className='flex flex-wrap gap-1.5'>
					{ROE_RULES.map((rule) => {
						const active = roe.rules.includes(rule.id);
						return (
							<button
								key={rule.id}
								type='button'
								onClick={() => updateROERule(rule.id)}
								className={cls(
									"text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors",
									active ?
										"border-red-800/60 bg-red-900/20 text-red-400"
									:	"border-lines text-fontz/60 hover:bg-highlight hover:text-white",
								)}>
								{rule.label}
							</button>
						);
					})}
				</div>
				<Field label='Custom Rules'>
					<textarea
						className='form resize-none h-16'
						value={roe.custom}
						onChange={(e) => updateROECustom(e.target.value)}
						placeholder='Additional rules not listed above...'
					/>
				</Field>
			</div>

			{/* Restrictions */}
			<div className='flex flex-col gap-6'>
				<SectionHeader title='Restrictions' />

				{/* Loadout */}
				<div className='flex flex-col gap-3'>
					<div className='flex items-center gap-3'>
						<span className='text-sm font-medium text-gray-400'>Loadout</span>
						<div className='flex gap-1.5'>
							{LOADOUT_MODES.map((m) => (
								<button
									key={m}
									type='button'
									onClick={() => updateLoadoutMode(m)}
									className={cls(
										"text-xs font-medium px-2.5 py-1 rounded-lg border transition-colors",
										restrictions.loadout.mode === m ?
											"border-btn bg-btn/10 text-btn"
										:	"border-lines text-fontz/60 hover:bg-highlight hover:text-white",
									)}>
									{m}
								</button>
							))}
						</div>
					</div>
					<div className='flex flex-col gap-4 pl-4 border-l-2 border-lines/20'>
						{["primary", "secondary", "sidearm"].map((slot) => (
							<WeaponSlotPicker
								key={slot}
								slotKey={slot}
								value={restrictions.loadout[slot]}
								onChange={(val) => updateLoadout(slot, val)}
							/>
						))}
					</div>
				</div>

				{/* Items */}
				<div className='flex flex-col gap-2'>
					<div className='flex items-center gap-3'>
						<span className='text-sm font-medium text-gray-400'>Items</span>
						<div className='flex gap-1.5'>
							{LIST_MODES.map((m) => (
								<button
									key={m}
									type='button'
									onClick={() => updateListSection("items", { mode: m })}
									className={cls(
										"text-xs font-medium px-2.5 py-1 rounded-lg border transition-colors",
										restrictions.items.mode === m ?
											"border-btn bg-btn/10 text-btn"
										:	"border-lines text-fontz/60 hover:bg-highlight hover:text-white",
									)}>
									{m}
								</button>
							))}
						</div>
					</div>
					{restrictions.items.mode === "List" && (
						<CheckGrid
							items={Object.keys(ITEMS)}
							selected={restrictions.items.list}
							onToggle={(n) => toggleListItem("items", n)}
						/>
					)}
				</div>

				{/* Perks */}
				<div className='flex flex-col gap-2'>
					<div className='flex items-center gap-3'>
						<span className='text-sm font-medium text-gray-400'>Perks</span>
						<div className='flex gap-1.5'>
							{LIST_MODES.map((m) => (
								<button
									key={m}
									type='button'
									onClick={() => updateListSection("perks", { mode: m })}
									className={cls(
										"text-xs font-medium px-2.5 py-1 rounded-lg border transition-colors",
										restrictions.perks.mode === m ?
											"border-btn bg-btn/10 text-btn"
										:	"border-lines text-fontz/60 hover:bg-highlight hover:text-white",
									)}>
									{m}
								</button>
							))}
						</div>
					</div>
					{restrictions.perks.mode === "List" && (
						<CheckGrid
							items={PERKS.map((p) => p.name)}
							selected={restrictions.perks.list}
							onToggle={(n) => toggleListItem("perks", n)}
						/>
					)}
				</div>

				{/* Vehicles */}
				<div className='flex flex-col gap-2'>
					<div className='flex items-center gap-3'>
						<span className='text-sm font-medium text-gray-400'>Vehicles</span>
						<div className='flex gap-1.5'>
							{LIST_MODES.map((m) => (
								<button
									key={m}
									type='button'
									onClick={() => updateListSection("vehicles", { mode: m })}
									className={cls(
										"text-xs font-medium px-2.5 py-1 rounded-lg border transition-colors",
										restrictions.vehicles.mode === m ?
											"border-btn bg-btn/10 text-btn"
										:	"border-lines text-fontz/60 hover:bg-highlight hover:text-white",
									)}>
									{m}
								</button>
							))}
						</div>
					</div>
					{restrictions.vehicles.mode === "List" && (
						<div className='flex flex-col gap-3'>
							<CheckGrid
								items={GARAGE.map((v) => v.name)}
								selected={restrictions.vehicles.list}
								onToggle={(n) => toggleListItem("vehicles", n)}
							/>
							<Field label='Custom Vehicle'>
								<input
									className='form'
									value={restrictions.vehicles.custom ?? ""}
									onChange={(e) =>
										updateListSection("vehicles", { custom: e.target.value })
									}
									placeholder='e.g. Blackhawk'
								/>
							</Field>
						</div>
					)}
				</div>
			</div>

			{/* Mods (PC only) */}
			{meta.platform === "PC" && (
				<div className='flex flex-col gap-3'>
					<SectionHeader title='Mods' />
					<CheckGrid
						items={MODS}
						selected={restrictions.mods.list}
						onToggle={(n) => toggleListItem("mods", n)}
					/>
					<Field label='Other Mods or Mod Settings'>
						<input
							className='form'
							value={restrictions.mods.custom ?? ""}
							onChange={(e) =>
								updateListSection("mods", { custom: e.target.value })
							}
							placeholder='e.g. Ghost Recon Reshade'
						/>
					</Field>
				</div>
			)}
		</div>
	);
}
