import { useLayoutEffect, useRef, type ReactNode } from "react";

import type { Area } from "../select/passage";

const MARGIN = 12;
const GAP = 10;

interface FloatingProps {
	area: Area;
	label: string;
	wide?: boolean;
	children: ReactNode;
}

const Floating = ({ area, label, wide = false, children }: FloatingProps) => {
	const ref = useRef<HTMLElement>(null);

	useLayoutEffect(() => {
		const panel = ref.current!;

		const place = () => {
			const { offsetWidth: width, offsetHeight: height } = panel;
			const below = area.bottom + GAP;
			const top = below + height <= innerHeight - MARGIN ? below : Math.max(MARGIN, area.top - GAP - height);
			const left = Math.max(MARGIN, Math.min(area.left, innerWidth - width - MARGIN));

			panel.style.top = `${top}px`;
			panel.style.left = `${left}px`;
		};

		place();

		const observer = new ResizeObserver(place);

		observer.observe(panel);

		return () => observer.disconnect();
	}, [area]);

	return (
		<section ref={ref} className={wide ? "card wide" : "card"} role="dialog" aria-label={label}>
			{children}
		</section>
	);
};

export default Floating;
