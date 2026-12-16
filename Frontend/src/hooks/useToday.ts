import { useEffect, useState } from "react";

import { getDateKey } from "../utils/date";

const CHECK_MS = 60_000;

export const useToday = () => {
	const [today, setToday] = useState(() => getDateKey(new Date()));

	useEffect(() => {
		const check = () => setToday(getDateKey(new Date()));
		const timer = window.setInterval(check, CHECK_MS);

		document.addEventListener("visibilitychange", check);

		return () => {
			window.clearInterval(timer);
			document.removeEventListener("visibilitychange", check);
		};
	}, []);

	return today;
};
