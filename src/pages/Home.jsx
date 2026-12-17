import { Button } from "@material-tailwind/react";
import { useEffect, useState, lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { Features, About, Contact, TacticalTerminal } from "@/components";
import { useAuthService } from "@/services/AuthService";

// Lazy-loaded so Leaflet + tile requests never hit the home page's
// first-paint bundle — only fetched once this section scrolls into view.
const MiniMapPreview = lazy(
	() => import("@/components/opscreator/MiniMapPreview"),
);

const Home = () => {
	const { signUp } = useAuthService();
	const [showTopButton, setShowTopButton] = useState(false);

	useEffect(() => {
		const handleScroll = () => setShowTopButton(window.scrollY > 300);
		window.addEventListener("scroll", handleScroll);
		return () => window.removeEventListener("scroll", handleScroll);
	}, []);

	const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
	const scrollToOpsCreator = () =>
		document
			.getElementById("ops-creator")
			?.scrollIntoView({ behavior: "smooth" });

	return (
		<div className='flex flex-col items-center bg-black'>
			{/* ── Hero ── */}
			<div className="flex flex-col lg:flex-row h-screen w-full bg-[url('/img/Ghosts.png')] bg-cover bg-center bg-neutral-800">
				{/* Left — headline + CTA */}
				<div className='w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-10'>
					<div className='flex flex-col items-center lg:items-start text-center lg:text-left max-w-lg gap-6'>
						<div className='font-mono text-[10px] tracking-[0.3em] uppercase text-btn'>
							Ghost Recon Tactical Sim
						</div>
						<h1 className='text-4xl md:text-5xl font-bold text-white leading-tight'>
							Command Your Unit.
							<br />
							Powered by AI.
						</h1>
						<p className='text-sm md:text-base text-fontz leading-relaxed'>
							Build and manage an elite special operations team. Generate
							AI-driven missions, track operator injuries, run persistent
							campaigns — all from a single tactical dashboard.
						</p>
						<Button
							className='btn'
							onClick={signUp}>
							Get Started — It&apos;s Free
						</Button>
						<button
							type='button'
							onClick={scrollToOpsCreator}
							className='font-mono text-xs tracking-widest uppercase text-lines/60 hover:text-btn transition-colors'>
							or build ops — no sign up required ↓
						</button>
					</div>
				</div>

				{/* Right — tactical terminal */}
				<div className='w-full lg:w-1/2 flex items-center justify-center p-6'>
					<TacticalTerminal />
				</div>
			</div>

			<Features />

			{/* ── Ops Creator promo ── */}
			<div
				id='ops-creator'
				className='w-full bg-black py-20 px-6 md:px-10 lg:px-20'>
				<div className='max-w-5xl mx-auto flex flex-col lg:flex-row items-center gap-12'>
					{/* Left — copy */}
					<div className='flex-1 flex flex-col gap-6'>
						<div className='font-mono text-[10px] tracking-[0.3em] uppercase text-btn'>
							No Account Required · Map-Driven
						</div>
						<h2 className='text-3xl md:text-4xl font-bold text-white leading-tight'>
							Click the Map.
							<br />
							Build the Op.
						</h2>
						<p className='text-sm text-fontz leading-relaxed max-w-md'>
							Ops Builder writes a full mission brief — province phases,
							objectives, rules of engagement, loadout, vehicle
							restrictions — by clicking Auroa or Golem directly to place
							every insertion, base, objective, and extraction. No hunting
							through dropdowns for a location name. No login. No backend.
							Generate a shareable link and the mission lives in the URL.
						</p>
						<ul className='flex flex-col gap-2'>
							{[
								"Click-to-place insertions, rally points, bases, and extraction on real island maps",
								"Multi-phase ops — each phase can chain multiple provinces with directional approach",
								"Multiple objectives per base — HVT, destroy, steal, recon, rescue, and more",
								"ROE checkboxes and custom rules",
								"Loadout locks with per-weapon attachment selection",
								"Item, perk, vehicle, and PC mod restrictions",
								"Draft autosaves locally — generate a link when ready",
							].map((item, i) => (
								<li
									key={i}
									className='flex items-start gap-2 text-fontz text-sm leading-relaxed'>
									<span className='mt-1.5 w-1 h-1 rounded-full bg-btn shrink-0' />
									{item}
								</li>
							))}
						</ul>
						<div className='flex items-center gap-4 mt-2'>
							<Link
								to='/ops/creator'
								className='btn font-mono text-[10px] tracking-widest uppercase py-2.5 px-6 rounded-sm'>
								Create an Op
							</Link>
						</div>
					</div>

					{/* Right — live map preview. Boxed to roughly Auroa's own
					    portrait aspect ratio so fitBounds sits naturally with
					    a little padding, the same way it does in the real
					    tool, instead of needing a crop/zoom hack. */}
					<div className='relative w-64 h-80 shrink-0 rounded-sm overflow-hidden border border-neutral-700/50 bg-neutral-900'>
						<Suspense
							fallback={
								<div className='absolute inset-0 animate-pulse bg-neutral-800' />
							}>
							<MiniMapPreview />
						</Suspense>
						<div className='pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent' />
					</div>
				</div>
			</div>

			<About />
			<Contact />

			{/* ── Bottom CTA ── */}
			<div className="flex h-screen w-full bg-[url('/img/Ghost2.png')] bg-cover bg-center bg-neutral-800">
				<div className='flex flex-col items-center justify-center text-center p-6 md:p-10 text-white w-full gap-6'>
					<div className='font-mono text-[10px] tracking-[0.3em] uppercase text-btn'>
						Awaiting Orders
					</div>
					<h2 className='text-3xl md:text-4xl lg:text-5xl font-bold'>
						Ready to Deploy?
					</h2>
					<p className='text-sm md:text-base text-fontz max-w-md leading-relaxed'>
						Your operators are standing by. Take command, plan your next
						operation, and lead your team into Auroa.
					</p>
					<Button
						className='btn'
						onClick={signUp}>
						Take Command
					</Button>
				</div>
			</div>

			{showTopButton && (
				<button
					onClick={scrollToTop}
					className='btn fixed bottom-8 right-8 font-mono text-[10px] tracking-widest uppercase py-2 px-5 rounded-sm shadow-lg transition duration-300'>
					↑ Top
				</button>
			)}
		</div>
	);
};

export default Home;
