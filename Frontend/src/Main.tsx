import { createRoot } from "react-dom/client";
import { useEffect, useMemo, useState } from "react";

import Header from "./layout/Header";
import Toolbar from "./layout/Toolbar";
import CardCollection from "./layout/CardCollection";
import type { ViewMode } from "./layout/CardCollection";
import Deck from "./layout/Deck";
import Review from "./layout/Review";
import WordModal from "./components/WordModal/WordModal";
import SupportCenter from "./components/Support/SupportCenter";
import StudyCard from "./components/StudyCard/StudyCard";
import Hero from "./layout/Hero";
import SideBar from "./layout/SideBar";

import type { Word, WordStatus } from "./components/WordCard/WordCard";

import { PageActions, type LevelFilter, type TranslationFilter } from "./layout/Toolbar";

import type { SidebarPage } from "./layout/SideBar";

import AuthForm from "./components/AuthForm/AuthForm";
import ConfirmDialog from "./components/Dialog/ConfirmDialog";
import WordForm from "./components/WordForm/WordForm";
import CenteredCard from "./layout/CenteredCard";
import SettingsPage, {
	SETTINGS_SECTIONS,
	type SettingsSection,
} from "./components/Settings/SettingsPage";

import { confirmEmail, logout } from "./api/auth";
import { ApiError, hasSession, onSessionEnd } from "./api/client";
import {
	deleteAccount,
	getActivity,
	getProfile,
	getRoles,
	getStatistics,
	getStreak,
	getSubscription,
	updateProfile,
	type ActivityByDate,
	type ProfileUpdate,
	type UserProfile,
	type UserStatistics,
} from "./api/users";
import { deleteWord, getWords, inLanguage } from "./api/vocabulary";
import {
	clearProgress,
	getStreakLength,
	mergeActivity,
	useProgress,
} from "./hooks/useProgress";
import { getDateKey } from "./utils/date";
import { startTheme } from "./utils/theme";
import { drawMissingPictures, redrawPicture } from "./api/pictures";
import {
	clearPreferences,
	getPreferences,
	savePreferences,
	type Preferences,
} from "./utils/preferences";

import formStyles from "../styles/Form.module.css";
import styles from "../styles/Main.module.css";
import { startLanguage, t, useLanguage } from "./i18n";

const root = document.getElementById("root");

startTheme();

interface UserData {
	user: UserProfile;
	roles: string[];
	subscription: string | null;
	statistics: UserStatistics;
	streak: number;
	activity: ActivityByDate;
	words: Word[];
}

interface MainProps extends UserData {
	onUpdateProfile: (data: ProfileUpdate) => Promise<void>;
	onConfirmEmail: (token: string) => Promise<void>;
	onWordSaved: (word: Word) => void;
	onWordDeleted: (id: string) => void;
}

/**
 * "#settings/ai" → "ai"; null for the words. The address keeps the page on a
 * reload, and the back button of the browser returns to the words.
 */
const readSettingsSection = (): SettingsSection | null => {
	const [page, section] = location.hash.slice(1).split("/");

	if (page !== "settings") return null;

	return section in SETTINGS_SECTIONS ? (section as SettingsSection) : "profile";
};

const Main = ({
	user,
	roles,
	subscription,
	statistics,
	streak,
	activity,
	words,
	onUpdateProfile,
	onConfirmEmail,
	onWordSaved,
	onWordDeleted,
}: MainProps) => {
	const progress = useProgress(user.userId);
	const { known, unknown, hard, favorites, archived, hidden } = progress;
	const { changeStatus, toggleFavorite, toggleArchive, toggleHidden, reviews, reviewWord } = progress;

	const [search, setSearch] = useState("");
	const [levelFilter, setLevelFilter] = useState<LevelFilter>("all");
	const [translationFilter, setTranslationFilter] = useState<TranslationFilter>("all");
	const [activePage, setActivePage] = useState<SidebarPage>("all");

	const [selectedWordId, setSelectedWordId] = useState<string | null>(null);

	// The word being edited, or null for a new one.
	const [editor, setEditor] = useState<{ wordId: string | null } | null>(null);
	const [wordToDelete, setWordToDelete] = useState<Word | null>(null);
	const [reportOpen, setReportOpen] = useState(false);

	const [viewMode, setViewMode] = useState<ViewMode>("deck");

	const [settingsSection, setSettingsSection] = useState(readSettingsSection);
	const [preferences, setPreferences] = useState(getPreferences);

	const changePreferences = (next: Preferences) => {
		savePreferences(next);
		setPreferences(next);

		// The cards show the translation in the language chosen: the words are read again.
		if (next.language !== preferences.language) {
			window.dispatchEvent(new Event(WORDS_CHANGED_EVENT));
		}
	};

	useEffect(() => {
		const sync = () => setSettingsSection(readSettingsSection());

		window.addEventListener("hashchange", sync);

		return () => window.removeEventListener("hashchange", sync);
	}, []);

	// A page opened from the bottom of another starts at its top.
	useEffect(() => {
		window.scrollTo({ top: 0 });
	}, [settingsSection === null]);

	const openSettings = (section: SettingsSection = "profile") => {
		location.hash = `settings/${section}`;
	};

	const closeSettings = () => {
		history.pushState(null, "", location.pathname + location.search);
		setSettingsSection(null);
	};

	const isAdmin = roles.includes("Admin");

	// The backend lets anyone change any word, so this is only a UI restriction.
	const canManage = (word: Word) => word.userId === user.userId || isAdmin;

	const getWordStatus = (id: string): WordStatus => {
		if (known.has(id)) return "known";
		if (hard.has(id)) return "hard";
		if (unknown.has(id)) return "unknown";
		return "unseen";
	};

	const availableWords = useMemo(
		() => words.filter((word) => !hidden.has(word.id)),
		[words, hidden],
	);

	const filteredWords = useMemo(() => {
		const query = search.trim().toLocaleLowerCase();

		// The hidden words are only on their own page.
		return words.filter((word) => {
			const id = word.id;

			if (hidden.has(id) !== (activePage === "hidden")) return false;

			const isArchived = archived.has(id);
			const status = getWordStatus(id);

			// Sidebar category
			let matchesPage = false;

			switch (activePage) {
				case "all":
					matchesPage = !isArchived;
					break;
				// "В процессе": the words being learnt and the words not known yet.
				case "learning":
					matchesPage = !isArchived && (status === "unknown" || status === "hard");
					break;
				case "known":
					matchesPage = !isArchived && status === "known";
					break;
				case "favorites":
					matchesPage = !isArchived && favorites.has(id);
					break;
				case "archive":
					matchesPage = isArchived;
					break;
				case "hidden":
					matchesPage = true;
					break;
			}

			if (!matchesPage) return false;

			// Level
			const matchesLevel = levelFilter === "all" || word.level === levelFilter;

			if (!matchesLevel) return false;

			// A translation into the language chosen in the filter.
			const matchesTranslation =
				translationFilter === "all" || word.translationLanguages.includes(translationFilter);

			if (!matchesTranslation) return false;

			const searchableText = [
				word.word,
				word.translation,
				word.transcription,
				word.partOfSpeech,
				word.level,
				...word.examples.flatMap(({ text, translation }) => [text, translation]),
			]
				.join(" ")
				.toLocaleLowerCase();

			return searchableText.includes(query);
		})
			// A language chosen in the filter is the one the cards show.
			.map((word) =>
				translationFilter === "all" ? word : inLanguage(word, translationFilter),
			);
	}, [
		words,
		hidden,
		search,
		levelFilter,
		translationFilter,
		activePage,
		known,
		unknown,
		hard,
		favorites,
		archived,
	]);

	const counts = useMemo(() => {
		const activeWords = availableWords.filter((word) => !archived.has(word.id));

		return {
			total: activeWords.length,
			learning: activeWords.filter((word) => unknown.has(word.id) || hard.has(word.id)).length,
			known: activeWords.filter((word) => known.has(word.id)).length,
			knownToday: activeWords.filter(
				(word) => progress.knownDates[word.id] === getDateKey(new Date()),
			).length,
			favorites: activeWords.filter((word) => favorites.has(word.id)).length,
			archived: availableWords.filter((word) => archived.has(word.id)).length,
			hidden: words.filter((word) => hidden.has(word.id)).length,
		};
	}, [words, availableWords, known, unknown, hard, favorites, archived, hidden]);

	// The spaced repetition: the words marked once, not put aside, whose day has come. The words
	// not known come first, then those being learnt, then the known; the longest due first.
	const review = useMemo(() => {
		const today = getDateKey(new Date());
		const marked = availableWords.filter((word) => !archived.has(word.id) && getWordStatus(word.id) !== "unseen");
		const dueOf = (id: string) => reviews[id]?.due ?? today;
		const order: Record<string, number> = { hard: 0, unknown: 1, known: 2 };

		const due = marked
			.filter((word) => dueOf(word.id) <= today)
			.sort((a, b) => order[getWordStatus(a.id)] - order[getWordStatus(b.id)] || dueOf(a.id).localeCompare(dueOf(b.id)));

		const later = marked.map((word) => dueOf(word.id)).filter((date) => date > today).sort();
		const next = later.length ? { date: later[0], count: later.filter((date) => date === later[0]).length } : null;

		return { due, next, hasMarked: marked.length > 0 };
		// getWordStatus reads known, unknown and hard.
	}, [availableWords, archived, reviews, known, unknown, hard]);

	const fullActivity = useMemo(
		() => mergeActivity(activity, progress.activity),
		[activity, progress.activity],
	);

	const currentStreak = Math.max(streak, getStreakLength(fullActivity));

	const selectedWord =
		filteredWords.find((word) => word.id === selectedWordId) ?? null;

	// The card must not open again when a word that has left the list returns.
	useEffect(() => {
		if (selectedWordId && !selectedWord) setSelectedWordId(null);
	}, [selectedWordId, selectedWord]);

	const selectedWordIndex =
		selectedWord ?
			filteredWords.findIndex((word) => word.id === selectedWord.id)
		:	-1;

	const hasPrevious = selectedWordIndex > 0;

	const hasNext =
		selectedWordIndex >= 0 && selectedWordIndex < filteredWords.length - 1;

	const changeView = (mode: ViewMode) => {
		setViewMode(mode);
		setSelectedWordId(null);
	};

	const closeCard = () => {
		setSelectedWordId(null);
	};

	const previousWord = () => {
		if (!hasPrevious) return;

		setSelectedWordId(filteredWords[selectedWordIndex - 1].id);
	};

	const nextWord = () => {
		if (!hasNext) return;

		setSelectedWordId(filteredWords[selectedWordIndex + 1].id);
	};

	// "Не интересует" hides the word, and on the page of the hidden ones brings it back: either
	// way it leaves the page shown, so the window goes on to its neighbour.
	const toggleHiddenWord = (id: string) => {
		const currentIndex = filteredWords.findIndex((word) => word.id === id);
		const neighbour = filteredWords[currentIndex + 1] ?? filteredWords[currentIndex - 1];

		toggleHidden(id);

		if (currentIndex !== -1) setSelectedWordId(neighbour?.id ?? null);
	};

	const resetFilters = () => {
		setSearch("");
		setLevelFilter("all");
		setTranslationFilter("all");
	};

	const navigate = (page: SidebarPage) => {
		setActivePage(page);
		setSelectedWordId(null);
	};

	const handleDeleteAccount = async () => {
		await deleteAccount();
		clearProgress(user.userId);
		clearPreferences();
	};

	const getPanelProps = (word: Word) => ({
		word,
		status: getWordStatus(word.id),
		isFavorite: favorites.has(word.id),
		isArchived: archived.has(word.id),
		isHidden: hidden.has(word.id),
		onToggleFavorite: toggleFavorite,
		onStatusChange: changeStatus,
		onArchive: toggleArchive,
		onDismiss: toggleHiddenWord,
		// Only an admin changes a card; a user adds words and deletes their own, but does not edit them.
		onEdit: isAdmin ? () => setEditor({ wordId: word.id }) : undefined,
		// A poor picture is drawn again by an administrator.
		onRedraw: isAdmin ? () => redrawPicture(word, onWordSaved) : undefined,
		onDelete: canManage(word) ? () => setWordToDelete(word) : undefined,
		// The translation into the chosen language, made and saved in the word.
		onAddTranslation:
			canManage(word) ?
				async () => {
					// Loaded on the first use: it brings the client of Claude, which the rest of the site does not need.
					const { addTranslation } = await import("./api/translate");

					onWordSaved(await addTranslation(word, preferences.language));
				}
			:	undefined,
		// The detailed definition for the details, written once and saved in the word.
		onExplain:
			canManage(word) ?
				async () => {
					const { explainWord } = await import("./api/explain");

					onWordSaved(await explainWord(word));
				}
			:	undefined,
	});

	return (
		<>
			<Header
				user={user}
				roles={roles}
				subscription={subscription}
				statistics={statistics}
				streak={currentStreak}
				dailyProgress={counts.knownToday}
				dailyGoal={preferences.dailyGoal}
				activity={fullActivity}
				knownWords={counts.known}
				learningWords={counts.learning}
				favoriteWords={counts.favorites}
				language={preferences.language}
				onLanguageChange={(language) => changePreferences({ ...preferences, language })}
				onConfirmEmail={onConfirmEmail}
				onOpenSettings={() => openSettings()}
				onReport={() => setReportOpen(true)}
				onLogout={logout}
			/>

			{settingsSection ?
				<SettingsPage
					user={user}
					roles={roles}
					subscription={subscription}
					statistics={statistics}
					preferences={preferences}
					onPreferencesChange={changePreferences}
					section={settingsSection}
					onSectionChange={openSettings}
					onBack={closeSettings}
					onUpdateProfile={onUpdateProfile}
					onDeleteAccount={handleDeleteAccount}
				/>
			:	<>
				<div className={styles.global}>
					<SideBar
						activePage={activePage}
						onNavigate={navigate}
						totalWords={counts.total}
						learningWords={counts.learning}
						knownWords={counts.known}
						favoriteWords={counts.favorites}
						archivedWords={counts.archived}
						hiddenWords={counts.hidden}
						reviewWords={review.due.length}
						onReport={() => setReportOpen(true)}
						onOpenSettings={() => openSettings()}
					/>

					<main className={styles.content}>
						<Hero page={activePage}>
							{activePage !== "review" && (
								<PageActions viewMode={viewMode} onViewModeChange={changeView} onAddWord={() => setEditor({ wordId: null })} />
							)}
						</Hero>

						{activePage === "review" ?
							<Review
								words={review.due}
								findWord={(id) => availableWords.find((word) => word.id === id)}
								reviews={reviews}
								getStatus={getWordStatus}
								isFavorite={(id) => favorites.has(id)}
								hasMarked={review.hasMarked}
								next={review.next}
								onAnswer={reviewWord}
								onDone={() => navigate("all")}
							/>
						:	<>
						<Toolbar
							search={search}
							onSearchChange={setSearch}
							levelFilter={levelFilter}
							onLevelChange={setLevelFilter}
							translationFilter={translationFilter}
							onTranslationChange={setTranslationFilter}
							onReset={resetFilters}
							filteredWordsCount={filteredWords.length}
						/>

						{filteredWords.length === 0 ?
							<p className={styles.empty}>
								{words.length === 0 ?
									t("main.emptyDictionary")
								:	t("main.emptyFilter")}
							</p>
						: viewMode === "deck" ?
							<Deck
								words={filteredWords}
								getStatus={getWordStatus}
								dailyProgress={counts.knownToday}
								dailyGoal={preferences.dailyGoal}
								currentId={selectedWordId}
								onSelect={setSelectedWordId}>
								{/* An answer to the word goes on to the next one (place.answered). */}
								{(word, place) => <StudyCard {...getPanelProps(word)} place={place} />}
							</Deck>
						:	<CardCollection
								words={filteredWords}
								getStatus={getWordStatus}
								favorites={favorites}
								viewMode={viewMode}
								onOpenCard={setSelectedWordId}
								onToggleFavorite={toggleFavorite}
							/>
						}
						</>
						}
					</main>
				</div>

				{selectedWord && viewMode !== "deck" && (
					<WordModal
						{...getPanelProps(selectedWord)}
						onClose={closeCard}
						onPrevious={previousWord}
						onNext={nextWord}
						hasPrevious={hasPrevious}
						hasNext={hasNext}
					/>
				)}

				{editor && (
					<WordForm
						wordId={editor.wordId}
						userId={user.userId}
						canCreateCommon={isAdmin}
						onSaved={onWordSaved}
						onClose={() => setEditor(null)}
					/>
				)}

				{wordToDelete && (
					<ConfirmDialog
						title={t("main.deleteTitle", { word: wordToDelete.word })}
						text={t("main.deleteText")}
						confirmLabel={t("common.delete")}
						onConfirm={async () => {
							await deleteWord(wordToDelete);
							onWordDeleted(wordToDelete.id);
						}}
						onClose={() => setWordToDelete(null)}
					/>
				)}
				</>
			}

			{/* Opened from the sidebar or the profile menu, on any page. */}
			{reportOpen && (
				<SupportCenter
					words={words.map(({ id, word, translation }) => ({ id, word, translation }))}
					onClose={() => setReportOpen(false)}
				/>
			)}
		</>
	);
};

/** Must match the event in Extension/src/api.js. */
const WORDS_CHANGED_EVENT = "vocabulary:words-changed";

const loadUserData = async (): Promise<UserData> => {
	const user = await getProfile();

	const [roles, subscription, statistics, streak, activity, words] =
		await Promise.all([
			getRoles(),
			getSubscription(),
			getStatistics(),
			getStreak(),
			getActivity(),
			getWords(user.userId),
		]);

	return { user, roles, subscription, statistics, streak, activity, words };
};

const App = () => {
	// The whole page is drawn again in a language chosen in the settings.
	useLanguage();

	const [signedIn, setSignedIn] = useState(hasSession);
	const [data, setData] = useState<UserData | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [attempt, setAttempt] = useState(0);

	useEffect(
		() =>
			onSessionEnd(() => {
				setSignedIn(false);
				setData(null);
			}),
		[],
	);

	useEffect(() => {
		if (!signedIn) return;

		let cancelled = false;

		setError(null);

		loadUserData().then(
			(loaded) => {
				if (!cancelled) setData(loaded);
			},
			(reason) => {
				if (cancelled) return;

				setError(
					reason instanceof ApiError ?
						reason.message
					:	t("main.loadFailed"),
				);
			},
		);

		return () => {
			cancelled = true;
		};
	}, [signedIn, attempt]);

	const userId = data?.user.userId;

	// The browser extension adds words and announces it with this event.
	useEffect(() => {
		if (!userId) return;

		const reloadWords = () => {
			getWords(userId).then(
				(words) => setData((current) => current && { ...current, words }),
				// The list stays as it is; the next reload will show the word.
				() => {},
			);
		};

		window.addEventListener(WORDS_CHANGED_EVENT, reloadWords);

		return () => window.removeEventListener(WORDS_CHANGED_EVENT, reloadWords);
	}, [userId]);

	// Words without a picture get one, drawn by the key of the settings: new
	// words at once, a few old ones a visit. The common catalog is changed only
	// by administrators.
	const words = data?.words;
	const roles = data?.roles;

	useEffect(() => {
		if (!userId || !words || !roles) return;

		const isAdmin = roles.includes("Admin");

		drawMissingPictures(
			words,
			(word) => word.userId === userId || (isAdmin && word.userId === null),
			(saved) => {
				setData(
					(current) =>
						current && {
							...current,
							words: current.words.map((word) => (word.id === saved.id ? saved : word)),
						},
				);
			},
		);
	}, [userId, words, roles]);

	const handleUpdateProfile = async (update: ProfileUpdate) => {
		const user = await updateProfile(update);

		setData((current) => current && { ...current, user });
	};

	const handleConfirmEmail = async (token: string) => {
		if (!data) return;

		await confirmEmail(data.user.userId, token);

		const user = await getProfile();

		setData((current) => current && { ...current, user });
	};

	const changeWords = (change: (words: Word[]) => Word[]) => {
		setData(
			(current) => current && { ...current, words: change(current.words) },
		);
	};

	const handleWordSaved = (saved: Word) => {
		changeWords((words) =>
			words.some(({ id }) => id === saved.id) ?
				words.map((word) => (word.id === saved.id ? saved : word))
			:	[saved, ...words],
		);
	};

	const handleWordDeleted = (id: string) => {
		changeWords((words) => words.filter((word) => word.id !== id));
	};

	if (!signedIn) return <AuthForm onSuccess={() => setSignedIn(true)} />;

	if (error) {
		return (
			<CenteredCard>
				<p role="alert">{error}</p>

				<button
					type="button"
					className={formStyles.primaryButton}
					onClick={() => setAttempt((current) => current + 1)}>
					{t("common.retry")}
				</button>

				<button
					type="button"
					className={formStyles.linkButton}
					onClick={logout}>
					{t("common.signOut")}
				</button>
			</CenteredCard>
		);
	}

	if (!data) {
		return (
			<CenteredCard>
				<p role="status">{t("common.loading")}</p>
			</CenteredCard>
		);
	}

	return (
		<Main
			{...data}
			onUpdateProfile={handleUpdateProfile}
			onConfirmEmail={handleConfirmEmail}
			onWordSaved={handleWordSaved}
			onWordDeleted={handleWordDeleted}
		/>
	);
};

// The texts of the language in use are loaded first.
void startLanguage().then(() => createRoot(root!).render(<App />));
