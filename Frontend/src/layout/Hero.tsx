import type { ComponentType } from "react";
import { Award, BookOpen, CircleCheck, Flame } from "lucide-react";

import type { SidebarPage } from "./SideBar";
import { useCountUp } from "../hooks/useCountUp";
import { pluralNoun } from "../utils/plural";

import styles from "./Hero.module.css";

interface HeroProps {
	page: SidebarPage;
	totalWords: number;
	knownWords: number;
	dayStreak: number;
	level: number;
}

const TITLES: Record<SidebarPage, string> = {
	all: "Все слова",
	learning: "В процессе",
	known: "Изученные",
	favorites: "Избранные",
	archive: "Архив",
};

const Hero = ({ page, totalWords, knownWords, dayStreak, level }: HeroProps) => {
	const known = totalWords > 0 ? Math.round((knownWords / totalWords) * 100) : 0;

	return (
		<header className={styles.hero}>
			<h1 className={styles.title}>{TITLES[page]}</h1>

			<div className={styles.panel}>
				<dl className={styles.stats}>
					<Stat
						icon={BookOpen}
						value={totalWords}
						label={pluralNoun(totalWords, "слово", "слова", "слов")}
					/>
					<Stat
						icon={CircleCheck}
						value={knownWords}
						label="изучено"
						className={styles.known}
					/>
					<Stat
						icon={Flame}
						value={dayStreak}
						label={`${pluralNoun(dayStreak, "день", "дня", "дней")} подряд`}
						className={styles.streak}
					/>
					<Stat icon={Award} value={level} label="уровень" />
				</dl>

				<div
					className={styles.progress}
					role="progressbar"
					aria-label="Изучено слов"
					aria-valuenow={known}
					aria-valuemin={0}
					aria-valuemax={100}
					aria-valuetext={`${known}%`}>
					<span style={{ width: `${known}%` }} />
				</div>
			</div>
		</header>
	);
};

interface StatProps {
	icon: ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
	value: number;
	label: string;
	className?: string;
}

const Stat = ({ icon: Icon, value, label, className = "" }: StatProps) => {
	const shown = useCountUp(value);

	return (
		<div className={`${styles.stat} ${className}`}>
			<Icon size={18} aria-hidden />
			<dd>{shown}</dd>
			<dt>{label}</dt>
		</div>
	);
};

export default Hero;
