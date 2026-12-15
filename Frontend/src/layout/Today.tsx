import { useEffect, useState, type CSSProperties } from "react";
import { Check, Plus, Repeat, X } from "lucide-react";

import type { Word, WordStatus } from "../components/WordCard/WordCard";
import WordImage from "../components/WordImage/WordImage";
import FlameIcon from "../components/FlameIcon/FlameIcon";
import Select from "../components/Select/Select";
import CardCollection from "./CardCollection";
import { getExtensionInfo } from "../api/extension";
import { addDays } from "../hooks/useProgress";
import { getDateKey } from "../utils/date";
import { TRANSLATION_LANGUAGES, type TranslationLanguage } from "../utils/preferences";

import formStyles from "../../styles/Form.module.css";
import styles from "./Today.module.css";
import { locale, t } from "../i18n";

const NEW_WORDS_SHOWN = 8;
const THUMBNAILS = 5;

interface TodayProps {
	userId: string;
	due: Word[];
	next: { date: string; count: number } | null;
	hasMarked: boolean;
	newWords: Word[];
	knownWords: number;
	learningWords: number;
	totalWords: number;
	knownToday: number;
	dailyGoal: number;
	streak: number;
	hasOwnWords: boolean;
	language: TranslationLanguage;
	getStatus: (id: string) => WordStatus;
	favorites: Set<string>;
	onLanguageChange: (language: TranslationLanguage) => void;
	onStartReview: () => void;
	onOpenWord: (id: string) => void;
	onToggleFavorite: (id: string) => void;
	onAddWord: () => void;
	onOpenExtensionSettings: () => void;
}

const formatDay = (date: string) => {
	if (date === addDays(getDateKey(new Date()), 1)) return t("review.tomorrow");

	const [year, month, day] = date.split("-").map(Number);

	return new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long" }).format(new Date(year, month - 1, day));
};

const welcomeKey = (userId: string) => `vocabulary.welcome.${userId}`;

const LANGUAGE_OPTIONS = (Object.keys(TRANSLATION_LANGUAGES) as TranslationLanguage[]).map((value) => ({
	value,
	label: TRANSLATION_LANGUAGES[value],
}));

const Welcome = ({
	userId,
	hasOwnWords,
	language,
	onLanguageChange,
	onAddWord,
	onOpenExtensionSettings,
}: Pick<TodayProps, "userId" | "hasOwnWords" | "language" | "onLanguageChange" | "onAddWord" | "onOpenExtensionSettings">) => {
	const [hidden, setHidden] = useState(() => localStorage.getItem(welcomeKey(userId)) === "hidden");
	const [extension, setExtension] = useState<boolean | undefined>(undefined);

	useEffect(() => {
		if (hidden) return;

		let current = true;

		getExtensionInfo().then((info) => current && setExtension(info !== null));

		return () => {
			current = false;
		};
	}, [hidden]);

	if (hidden || (hasOwnWords && extension)) return null;

	const hide = () => {
		localStorage.setItem(welcomeKey(userId), "hidden");
		setHidden(true);
	};

	const done = <span className={styles.done}><Check size={15} aria-hidden="true" />{t("today.stepDone")}</span>;

	return (
		<section className={styles.welcome} aria-labelledby="welcome-title">
			<div className={styles.welcomeHead}>
				<div>
					<h2 id="welcome-title">{t("today.welcome")}</h2>
					<p className={styles.muted}>{t("today.welcomeHint")}</p>
				</div>

				<button type="button" className={styles.hide} onClick={hide} aria-label={t("today.hideWelcome")} title={t("today.hideWelcome")}>
					<X size={18} aria-hidden="true" />
				</button>
			</div>

			<ol className={styles.steps}>
				<li>
					<div>
						<h3>{t("today.stepLanguage")}</h3>
						<p className={styles.muted}>{t("today.stepLanguageHint")}</p>
					</div>
					<Select label={t("today.stepLanguage")} value={language} options={LANGUAGE_OPTIONS} onChange={onLanguageChange} />
				</li>

				<li data-done={hasOwnWords || undefined}>
					<div>
						<h3>{t("today.stepWord")}</h3>
						<p className={styles.muted}>{t("today.stepWordHint")}</p>
					</div>
					{hasOwnWords ? done : (
						<button type="button" className={formStyles.secondaryButton} onClick={onAddWord}>
							<Plus size={17} aria-hidden="true" />
							{t("today.stepWordAction")}
						</button>
					)}
				</li>

				<li data-done={extension || undefined}>
					<div>
						<h3>{t("today.stepExtension")}</h3>
						<p className={styles.muted}>{t("today.stepExtensionHint")}</p>
					</div>
					{extension ? done : (
						<button type="button" className={formStyles.secondaryButton} onClick={onOpenExtensionSettings}>
							{t("today.stepExtensionAction")}
						</button>
					)}
				</li>
			</ol>
		</section>
	);
};

const Today = (props: TodayProps) => {
	const { due, next, hasMarked, newWords, knownWords, learningWords, totalWords, knownToday, dailyGoal, streak } = props;
	const [showAll, setShowAll] = useState(false);

	const newCount = Math.max(0, totalWords - knownWords - learningWords);
	const goalShare = Math.min(1, dailyGoal > 0 ? knownToday / dailyGoal : 0);
	const shownNew = showAll ? newWords : newWords.slice(0, NEW_WORDS_SHOWN);

	return (
		<div className={styles.today}>
			<Welcome {...props} />

			<div className={styles.top}>
				<section className={styles.review} aria-labelledby="today-review">
					{due.length > 0 ?
						<>
							<div className={styles.thumbnails} aria-hidden="true">
								{due.slice(0, THUMBNAILS).map((word, index) => (
									<span key={word.id} className={styles.thumbnail} style={{ "--i": index } as CSSProperties}>
										<WordImage word={word} className={styles.thumbnailImage} />
									</span>
								))}
							</div>
							<h2 id="today-review">{t("today.dueTitle", { count: due.length })}</h2>
							<p className={styles.muted}>
								{due.slice(0, 3).map((word) => word.word).join(", ")}
								{due.length > 3 && " …"}
							</p>
							<button type="button" className={`${formStyles.primaryButton} ${styles.start}`} onClick={props.onStartReview}>
								<Repeat size={17} aria-hidden="true" />
								{t("today.startReview")}
							</button>
						</>
					: hasMarked ?
						<>
							<h2 id="today-review">{t("review.allDone")}</h2>
							{next && <p className={styles.muted}>{t("review.next", { when: formatDay(next.date), count: next.count })}</p>}
						</>
					:	<>
							<h2 id="today-review">{t("today.noMarkedTitle")}</h2>
							<p className={styles.muted}>{t("today.noMarkedHint")}</p>
							{newWords[0] && (
								<button type="button" className={`${formStyles.primaryButton} ${styles.start}`} onClick={() => props.onOpenWord(newWords[0].id)}>
									{t("today.openFirst")}
								</button>
							)}
						</>
					}
				</section>

				<section className={styles.goal} aria-labelledby="today-goal">
					<h2 id="today-goal" className={styles.label}>{t("today.goal")}</h2>
					<p className={styles.goalText}>
						{knownToday >= dailyGoal ? t("today.goalReached") : t("today.goalProgress", { done: knownToday, goal: dailyGoal })}
					</p>
					<div
						className={styles.meter}
						role="progressbar"
						aria-label={t("today.goal")}
						aria-valuemin={0}
						aria-valuemax={dailyGoal}
						aria-valuenow={Math.min(knownToday, dailyGoal)}>
						<span style={{ width: `${goalShare * 100}%` }} />
					</div>

					<p className={styles.streak}>
						<FlameIcon size={22} className={streak > 0 ? "" : styles.flameOff} />
						{streak > 0 ? t("today.streak", { count: streak }) : t("today.noStreak")}
					</p>
				</section>
			</div>

			{totalWords > 0 && (
				<section className={styles.collection} aria-labelledby="today-collection">
					<h2 id="today-collection" className={styles.label}>{t("today.collection")}</h2>
					<div className={styles.bar} aria-hidden="true">
						<span className={styles.known} style={{ flexGrow: knownWords }} />
						<span className={styles.learning} style={{ flexGrow: learningWords }} />
						<span className={styles.fresh} style={{ flexGrow: newCount }} />
					</div>
					<ul className={styles.legend}>
						<li className={styles.known}>{t("status.known")} <b>{knownWords}</b></li>
						<li className={styles.learning}>{t("status.unknown")} <b>{learningWords}</b></li>
						<li className={styles.fresh}>{t("today.new")} <b>{newCount}</b></li>
					</ul>
				</section>
			)}

			<section aria-labelledby="today-new">
				<div className={styles.sectionHead}>
					<h2 id="today-new">{t("today.newWords")}</h2>
					{newWords.length > NEW_WORDS_SHOWN && (
						<button type="button" className={styles.more} onClick={() => setShowAll(!showAll)} aria-expanded={showAll}>
							{showAll ? t("today.showLess") : t("today.showAll", { count: newWords.length })}
						</button>
					)}
				</div>

				{newWords.length === 0 ?
					<p className={styles.muted}>{t("today.noNew")}</p>
				:	<CardCollection
						words={shownNew}
						getStatus={props.getStatus}
						favorites={props.favorites}
						viewMode="grid"
						onOpenCard={props.onOpenWord}
						onToggleFavorite={props.onToggleFavorite}
					/>
				}
			</section>
		</div>
	);
};

export default Today;
