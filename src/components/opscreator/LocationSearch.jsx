import { useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { AUROA, GOLEM } from "@/config";
import { getProvinceDisplayName } from "@/myMap/regionLink";

// Merges AUROA + GOLEM into one flat, searchable list — this is the
// accessibility/"can't find it on the map" path, not optional per spec.
const ALL_LOCATIONS = Object.entries({ ...AUROA, ...GOLEM }).flatMap(
	([groupKey, group]) =>
		(group.locations || []).map((loc) => ({
			loc,
			groupKey,
			island: group.map || "auroa",
		})),
);

export default function LocationSearch({ onSelect }) {
	const [query, setQuery] = useState("");

	const results = useMemo(() => {
		const q = query.trim().toLowerCase();
		if (!q) return [];
		return ALL_LOCATIONS.filter((r) => r.loc.name.toLowerCase().includes(q)).slice(
			0,
			20,
		);
	}, [query]);

	return (
		<div className='flex flex-col gap-1.5 relative'>
			<div className='flex items-center gap-2 px-3 py-2 border border-lines rounded-lg bg-blk/50'>
				<FontAwesomeIcon
					icon={faMagnifyingGlass}
					className='text-lines/50'
				/>
				<input
					type='text'
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					placeholder='Search any location...'
					className='flex-1 bg-transparent text-sm text-fontz outline-none placeholder:text-gray-500'
				/>
			</div>
			{results.length > 0 && (
				<div className='absolute top-full left-0 right-0 mt-1 z-[600] max-h-64 overflow-y-auto flex flex-col border border-lines rounded-lg bg-blk shadow-2xl'>
					{results.map((r) => (
						<button
							key={`${r.groupKey}:${r.loc.name}`}
							type='button'
							onClick={() => {
								onSelect(r.loc, r.groupKey, r.island);
								setQuery("");
							}}
							className='text-left px-3 py-2 text-sm text-fontz/80 hover:bg-highlight hover:text-white transition-colors border-b border-lines/10 last:border-0'>
							<div className='truncate'>{r.loc.name}</div>
							<div className='text-[10px] font-mono uppercase tracking-widest text-lines/50'>
								{getProvinceDisplayName(r.groupKey)} · {r.island}
							</div>
						</button>
					))}
				</div>
			)}
		</div>
	);
}
