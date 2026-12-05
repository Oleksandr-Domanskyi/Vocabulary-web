import { useLayoutEffect, useRef, type ReactNode } from "react";

import type { Area } from "../select/passage";

const MARGIN = 12;
const GAP = 10;

interface FloatingProps {
	area: Area;
	label: string;
	/** The text mode needs more room for paragraphs. */
	wide?: boolean;
	children: ReactNode;
}

/** A panel next to the selected area: below it if it fits, otherwise above. */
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

		// The card grows when its data arrives.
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
