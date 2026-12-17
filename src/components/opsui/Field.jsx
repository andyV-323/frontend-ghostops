import { labelCls } from "./helpers";

export default function Field({ label, children }) {
	return (
		<div className='flex flex-col w-full'>
			<label className={labelCls}>{label}</label>
			{children}
		</div>
	);
}
