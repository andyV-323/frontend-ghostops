import {
	WEAPONS_BY_TYPE,
	WEAPON_TYPES,
	WEAPON_COMPATIBILITY,
} from "@/config/weapons";
import Field from "./Field";

export default function WeaponSlotPicker({ slotKey, value, onChange }) {
	const isSidearm = slotKey === "sidearm";
	const compat =
		value.weaponId ? (WEAPON_COMPATIBILITY[value.weaponId] ?? {}) : {};
	const compatSlots = Object.entries(compat).filter(
		([, opts]) => opts.length > 0,
	);

	function changeWeapon(weaponId) {
		onChange({ weaponId, attachments: {} });
	}
	function changeAttachment(slotName, val) {
		onChange({
			...value,
			attachments: { ...value.attachments, [slotName]: val },
		});
	}

	return (
		<div className='flex flex-col gap-2'>
			<Field label={slotKey}>
				<select
					className='form'
					value={value.weaponId}
					onChange={(e) => changeWeapon(e.target.value)}>
					<option value=''>— No Weapon —</option>
					{isSidearm ?
						WEAPONS_BY_TYPE.HDG.map((w) => (
							<option
								key={w}
								value={w}>
								{w}
							</option>
						))
					:	Object.entries(WEAPONS_BY_TYPE)
							.filter(([t]) => t !== "HDG")
							.map(([type, weapons]) => (
								<optgroup
									key={type}
									label={WEAPON_TYPES[type]?.name || type}>
									{weapons.map((w) => (
										<option
											key={w}
											value={w}>
											{w}
										</option>
									))}
								</optgroup>
							))
					}
				</select>
			</Field>

			{compatSlots.length > 0 && (
				<div className='pl-4 border-l-2 border-lines/20 flex flex-col gap-2'>
					{compatSlots.map(([slotName, opts]) => (
						<Field
							key={slotName}
							label={slotName}>
							<select
								className='form'
								value={value.attachments?.[slotName] ?? ""}
								onChange={(e) => changeAttachment(slotName, e.target.value)}>
								<option value=''>— None —</option>
								{opts.map((o) => (
									<option
										key={o}
										value={o}>
										{o}
									</option>
								))}
							</select>
						</Field>
					))}
				</div>
			)}
		</div>
	);
}
