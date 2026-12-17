import { cls } from "./helpers";

export default function IconBtn({ onClick, title, children, danger }) {
	return (
		<button
			type='button'
			onClick={onClick}
			title={title}
			className={cls(
				"text-xs font-medium px-2.5 py-1 rounded-lg border transition-colors",
				danger ?
					"border-red-900/50 text-red-400 hover:bg-red-900/20"
				:	"border-lines text-fontz/70 hover:bg-highlight hover:text-white",
			)}>
			{children}
		</button>
	);
}
