import { cls, chipCls, chipActiveCls, chipInactiveCls } from "./helpers";

export default function CheckGrid({ items, selected, onToggle }) {
	const set = new Set(selected);
	return (
		<div className='grid grid-cols-3 gap-1.5 sm:grid-cols-4'>
			{items.map((item) => {
				const active = set.has(item);
				return (
					<button
						key={item}
						type='button'
						onClick={() => onToggle(item)}
						className={cls(chipCls, active ? chipActiveCls : chipInactiveCls)}>
						{item}
					</button>
				);
			})}
		</div>
	);
}
