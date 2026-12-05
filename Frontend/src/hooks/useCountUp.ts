import { useEffect, useRef, useState } from "react";

/** Counts up to the value once, when the page opens, then follows it. */
export const useCountUp = (value: number, duration = 700) => {
	const [shown, setShown] = useState(value);
	const counted = useRef(false);

	useEffect(() => {
		if (counted.current) {
			setShown(value);
			return;
		}

		counted.current = true;

		if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

		const start = performance.now();
		let frame = 0;

		const step = (now: number) => {
			const progress = Math.min(1, (now - start) / duration);

			setShown(Math.round(value * (1 - (1 - progress) ** 3)));

			if (progress < 1) frame = requestAnimationFrame(step);
		};

		frame = requestAnimationFrame(step);

		return () => cancelAnimationFrame(frame);
	}, [value, duration]);

	return shown;
};
