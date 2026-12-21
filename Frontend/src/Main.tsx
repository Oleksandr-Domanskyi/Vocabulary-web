import { createRoot } from "react-dom/client";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import Header from "./layout/Header";
import Toolbar from "./layout/Toolbar";
import CardCollection from "./layout/CardCollection";
import type { ViewMode } from "./layout/CardCollection";
import Review from "./layout/Review";
import Quiz from "./layout/Quiz";
import Spelling from "./layout/Spelling";
import Today from "./layout/Today";
import WordModal from "./components/WordModal/WordModal";
import SupportCenter from "./components/Support/SupportCenter";
import Hero from "./layout/Hero";
import SideBar from "./layout/SideBar";

import type { Word, WordStatus } from "./components/WordCard/WordCard";

import { PageActions, type LevelFilter, type SortOrder, type TranslationFilter } from "./layout/Toolbar";

import type { SidebarPage } from "./layout/SideBar";

import AdminPanel from "./components/AdminPanel/AdminPanel";
import AddWord from "./components/AddWord/AddWord";
import AuthForm from "./components/AuthForm/AuthForm";
import ConfirmEmail from "./components/ConfirmEmail/ConfirmEmail";
import PictureLimit from "./components/PictureLimit/PictureLimit";
import ConfirmDialog from "./components/Dialog/ConfirmDialog";
import WordForm from "./components/WordForm/WordForm";
import CenteredCard from "./layout/CenteredCard";
import SettingsPage, {
	SETTINGS_SECTIONS,
	type SettingsSection,
} from "./components/Settings/SettingsPage";

import { logout } from "./api/auth";
import { takeGoogleAnswer } from "./api/google";
import { ApiError, hasSession, onSessionEnd } from "./api/client";
import { startLive } from "./api/live";
import {
	deleteAccount,
	getActivity,
	getProfile,
	getRoles,
	getStatistics,
	getStreak,
	getSubscription,
	updateProfile,
	type ActivityAction,
	type ActivityByDate,
	type ProfileUpdate,
	type UserProfile,
	type UserStatistics,
} from "./api/users";
import { addActivity, clearActivity, sendActivity } from "./api/activityQueue";
import { deleteWord, getFirstWords, getOtherWords, getWords, inLanguage, joinWords } from "./api/vocabulary";
import {
	clearProgress,
	getStreakLength,
	mergeActivity,
	syncProgress,
	useProgress,
} from "./hooks/useProgress";
import { clearNotifications, useNotifications } from "./hooks/useNotifications";
import { useToday } from "./hooks/useToday";
import { startTheme } from "./utils/theme";
import { drawMissingPictures, isPictureLimitReached, onPictureLimitChange, redrawPicture } from "./api/pictures";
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
	wordPages: number;
}

interface MainProps extends UserData {
	onUpdateProfile: (data: ProfileUpdate) => Promise<void>;
	onProfileChanged: () => Promise<void>;
	onWordSaved: (word: Word) => void;
	onWordDeleted: (id: string) => void;
	onActivity: (action: ActivityAction) => void;
}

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
	onProfileChanged,
	onWordSaved,
	onWordDeleted,
	onActivity,
}: MainProps) => {
	const progress = useProgress(user.userId);
	const today = useToday();
	const { known, unknown, hard, favorites, archived, hidden } = progress;
	const { changeStatus, toggleFavorite, toggleArchive, toggleHidden, reviews, reviewWord, claimReward, claimPracticeReward } = progress;

	const [search, setSearch] = useState("");
	const [levelFilter, setLevelFilter] = useState<LevelFilter>("all");
	const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
	const [translationFilter, setTranslationFilter] = useState<TranslationFilter>("all");
	const [activePage, setActivePage] = useState<SidebarPage>("today");

	const [selectedWordId, setSelectedWordId] = useState<string | null>(null);

	const [editedWordId, setEditedWordId] = useState<string | null>(null);
	const [addingWord, setAddingWord] = useState(false);
	const [wordToDelete, setWordToDelete] = useState<Word | null>(null);
	const [support, setSupport] = useState<{ ticketId: string | null } | null>(null);

	const [viewMode, setViewMode] = useState<ViewMode>("grid");

	const [settingsSection, setSettingsSection] = useState(readSettingsSection);
	const [preferences, setPreferences] = useState(getPreferences);

	const changePreferences = (next: Preferences) => {
		savePreferences(next);
		setPreferences(next);

		if (next.language !== preferences.language) {
			window.dispatchEvent(new Event(WORDS_CHANGED_EVENT));
		}
	};

	useEffect(() => {
		const sync = () => setSettingsSection(readSettingsSection());

		window.addEventListener("hashchange", sync);

		return () => window.removeEventListener("hashchange", sync);
	}, []);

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

	const canManage = (word: Word) => word.userId === user.userId || isAdmin;

	const getWordStatus = (id: string): WordStatus => {
		if (known.has(id)) return "known";
		if (hard.has(id)) return "hard";
		if (unknown.has(id)) return "unknown";
		return "unseen";
	};

	const markWord = (id: string, status: WordStatus) => {
		if (status !== "unseen" && getWordStatus(id) !== status) {
			const action = status === "known" ? "Known" : "Learning";

			if (claimReward(id, action)) onActivity(action);
		}

		changeStatus(id, status);
	};

	const answerReview = (id: string, answer: Exclude<WordStatus, "unseen">) => {
		onActivity(answer === "known" ? "Remembered" : "Forgotten");
		reviewWord(id, answer);
	};

	const newWordIds = () => new Set(words.filter((word) => getWordStatus(word.id) === "unseen").map((word) => word.id));
	const [freshIds, setFreshIds] = useState(newWordIds);

	const availableWords = useMemo(
		() => words.filter((word) => !hidden.has(word.id)),
		[words, hidden],
	);

	const filterWords = (page: SidebarPage) => {
		const query = search.trim().toLocaleLowerCase();

		return words.filter((word) => {
			const id = word.id;

			if (hidden.has(id) !== (page === "hidden")) return false;

			const isArchived = archived.has(id);
			const status = getWordStatus(id);

			let matchesPage = false;

			switch (page) {
				case "all":
					matchesPage = !isArchived;
					break;
				case "today":
					matchesPage = !isArchived && (status === "unseen" || freshIds.has(id));
					break;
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
				case "quiz":
				case "spelling":
				case "listening":
					matchesPage = !isArchived;
					break;
			}

			if (!matchesPage) return false;
			if (page === "today" || page === "quiz" || page === "spelling" || page === "listening") return true;

			const matchesLevel = levelFilter === "all" || word.level === levelFilter;

			if (!matchesLevel) return false;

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
			.map((word) =>
				translationFilter === "all" ? word : inLanguage(word, translationFilter),
			)
			.sort(SORTS[sortOrder]);
	};

	const filterDeps = [freshIds, words, hidden, search, levelFilter, translationFilter, sortOrder, known, unknown, hard, favorites, archived];
	const filteredWords = useMemo(() => filterWords(activePage), [...filterDeps, activePage]);

	const counts = useMemo(() => {
		const activeWords = availableWords.filter((word) => !archived.has(word.id));

		return {
			total: activeWords.length,
			learning: activeWords.filter((word) => unknown.has(word.id) || hard.has(word.id)).length,
			known: activeWords.filter((word) => known.has(word.id)).length,
			knownToday: activeWords.filter(
				(word) => progress.knownDates[word.id] === today,
			).length,
			favorites: activeWords.filter((word) => favorites.has(word.id)).length,
			archived: availableWords.filter((word) => archived.has(word.id)).length,
			hidden: words.filter((word) => hidden.has(word.id)).length,
		};
	}, [words, availableWords, known, unknown, hard, favorites, archived, hidden, today]);

	const review = useMemo(() => {
		const marked = availableWords.filter((word) => !archived.has(word.id) && getWordStatus(word.id) !== "unseen");
		const dueOf = (id: string) => reviews[id]?.due ?? today;
		const order: Record<string, number> = { hard: 0, unknown: 1, known: 2 };

		const due = marked
			.filter((word) => dueOf(word.id) <= today)
			.sort((a, b) => order[getWordStatus(a.id)] - order[getWordStatus(b.id)] || dueOf(a.id).localeCompare(dueOf(b.id)));

		const later = marked.map((word) => dueOf(word.id)).filter((date) => date > today).sort();
		const next = later.length ? { date: later[0], count: later.filter((date) => date === later[0]).length } : null;

		return { due, next, hasMarked: marked.length > 0 };
	}, [availableWords, archived, reviews, known, unknown, hard, today]);

	const notifications = useNotifications(user.userId, review.due.length, today);

	const fullActivity = useMemo(
		() => mergeActivity(activity, progress.activity),
		[activity, progress.activity],
	);

	const currentStreak = Math.max(streak, getStreakLength(fullActivity));

	const selectedWord =
		filteredWords.find((word) => word.id === selectedWordId) ?? null;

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
		if (page === "today") setFreshIds(newWordIds());
		setActivePage(page);
		setSelectedWordId(null);
	};

	const handleDeleteAccount = async () => {
		await deleteAccount();
		clearProgress(user.userId);
		clearActivity(user.userId);
		clearNotifications(user.userId);
		clearPreferences();
	};

	const getPanelProps = (word: Word) => ({
		word,
		status: getWordStatus(word.id),
		isFavorite: favorites.has(word.id),
		isArchived: archived.has(word.id),
		isHidden: hidden.has(word.id),
		onToggleFavorite: toggleFavorite,
		onStatusChange: markWord,
		onArchive: toggleArchive,
		onDismiss: toggleHiddenWord,
		onEdit: isAdmin ? () => setEditedWordId(word.id) : undefined,
		onRedraw: canManage(word) ? () => redrawPicture(word, onWordSaved) : undefined,
		onConnectAi: () => {
			closeCard();
			openSettings("ai");
		},
		onDelete: canManage(word) ? () => setWordToDelete(word) : undefined,
		onAddTranslation:
			canManage(word) ?
				async () => {
					const { addTranslation } = await import("./api/translate");

					onWordSaved(await addTranslation(word, preferences.language));
				}
			:	undefined,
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
				onOpenSettings={() => openSettings()}
				onProfileChanged={onProfileChanged}
				onOpenAdmin={() => {
					if (settingsSection) closeSettings();
					navigate("admin");
				}}
				onReport={() => setSupport({ ticketId: null })}
				notifications={{
					dueWords: notifications.dueWords,
					today: notifications.today,
					tickets: notifications.tickets,
					count: notifications.count,
					pictureLimitAt: notifications.pictureLimitAt,
					onOpen: notifications.markSeen,
					onHideTicket: notifications.hideTicket,
					onHideReview: notifications.hideReview,
					onHideLimit: notifications.hideLimit,
					onConnectAi: () => openSettings("ai"),
					onStartReview: () => {
						if (settingsSection) closeSettings();
						navigate("review");
					},
					onOpenTicket: (ticketId) => setSupport({ ticketId }),
				}}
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
					onProfileChanged={onProfileChanged}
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
						isAdmin={isAdmin}
						onReport={() => setSupport({ ticketId: null })}
						onOpenSettings={() => openSettings()}
					/>

					<main className={styles.content}>
						<Hero page={activePage}>
							{activePage !== "review" && activePage !== "quiz" && activePage !== "spelling" && activePage !== "listening" && activePage !== "today" && activePage !== "admin" && (
								<PageActions viewMode={viewMode} onViewModeChange={changeView} onAddWord={() => setAddingWord(true)} />
							)}
						</Hero>

						<PictureLimit onConnect={() => openSettings("ai")} />

						{activePage === "today" ?
							<Today
								userId={user.userId}
								due={review.due}
								next={review.next}
								hasMarked={review.hasMarked}
								newWords={filteredWords}
								knownWords={counts.known}
								learningWords={counts.learning}
								totalWords={counts.total}
								knownToday={counts.knownToday}
								dailyGoal={preferences.dailyGoal}
								streak={currentStreak}
								hasOwnWords={words.some((word) => word.userId === user.userId)}
								language={preferences.language}
								getStatus={getWordStatus}
								favorites={favorites}
								onLanguageChange={(language) => changePreferences({ ...preferences, language })}
								onStartReview={() => navigate("review")}
								onOpenWord={setSelectedWordId}
								onToggleFavorite={toggleFavorite}
							/>
						: activePage === "quiz" ?
							<Quiz
								words={availableWords.filter((word) => !archived.has(word.id))}
								getStatus={getWordStatus}
								onCorrect={(id) => {
									if (claimPracticeReward("quiz", id)) onActivity("Quiz");
								}}
								onOpenWord={setSelectedWordId}
								onDone={() => navigate("today")}
							/>
						: activePage === "spelling" ?
							<Spelling
								words={availableWords.filter((word) => !archived.has(word.id))}
								getStatus={getWordStatus}
								onCorrect={(id) => {
									if (claimPracticeReward("spelling", id)) onActivity("Spelling");
								}}
								onOpenWord={setSelectedWordId}
								onDone={() => navigate("today")}
							/>
						: activePage === "listening" ?
							<Spelling
								mode="listening"
								words={availableWords.filter((word) => !archived.has(word.id))}
								getStatus={getWordStatus}
								onCorrect={(id) => {
									if (claimPracticeReward("listening", id)) onActivity("Listening");
								}}
								onOpenWord={setSelectedWordId}
								onDone={() => navigate("today")}
							/>
						: activePage === "review" ?
							<Review
								words={review.due}
								findWord={(id) => availableWords.find((word) => word.id === id)}
								reviews={reviews}
								hasMarked={review.hasMarked}
								next={review.next}
								onAnswer={answerReview}
								onDone={() => navigate("today")}
							/>
						: activePage === "admin" ?
							<AdminPanel
								userId={user.userId}
								onWordSaved={(word) => {
									if (word.userId === null || word.userId === user.userId) onWordSaved(word);
								}}
								onWordDeleted={onWordDeleted}
								onConnectAi={() => openSettings("ai")}
							/>
						:	<>
						<Toolbar
							search={search}
							onSearchChange={setSearch}
							levelFilter={levelFilter}
							onLevelChange={setLevelFilter}
							translationFilter={translationFilter}
							onTranslationChange={setTranslationFilter}
							sortOrder={sortOrder}
							onSortChange={setSortOrder}
							onReset={resetFilters}
							filteredWordsCount={filteredWords.length}
						/>

						{filteredWords.length === 0 ?
							<p className={styles.empty}>
								{words.length === 0 ?
									t("main.emptyDictionary")
								:	t("main.emptyFilter")}
							</p>
						:	<CardCollection
								words={filteredWords}
								getStatus={getWordStatus}
								favorites={favorites}
								viewMode={viewMode}
								onOpenCard={setSelectedWordId}
								onToggleFavorite={toggleFavorite}
								getActions={(word) => ({
									isArchived: archived.has(word.id),
									isHidden: hidden.has(word.id),
									onArchive: toggleArchive,
									onDismiss: toggleHidden,
									onDelete: canManage(word) ? setWordToDelete : undefined,
								})}
							/>
						}
						</>
						}
					</main>
				</div>

				{selectedWord && (
					<WordModal
						{...getPanelProps(selectedWord)}
						onClose={closeCard}
						onPrevious={previousWord}
						onNext={nextWord}
						hasPrevious={hasPrevious}
						hasNext={hasNext}
					/>
				)}

				{addingWord && (
					<AddWord
						userId={user.userId}
						language={preferences.language}
						words={words}
						canCreateCommon={isAdmin}
						onAdded={(word) => {
							onWordSaved(word);
							setAddingWord(false);
							resetFilters();
							navigate("all");
							setSelectedWordId(word.id);
						}}
						onConnectAi={() => {
							setAddingWord(false);
							openSettings("ai");
						}}
						onClose={() => setAddingWord(false)}
					/>
				)}

				{editedWordId && (
					<WordForm wordId={editedWordId} onSaved={onWordSaved} onClose={() => setEditedWordId(null)} />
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

			{support && (
				<SupportCenter
					words={words.map(({ id, word, translation }) => ({ id, word, translation }))}
					ticketId={support.ticketId}
					onRead={notifications.refresh}
					onClose={() => setSupport(null)}
				/>
			)}
		</>
	);
};

const byDate = (word: Word) => Date.parse(word.createdAt) || 0;

const SORTS: Record<SortOrder, (a: Word, b: Word) => number> = {
	newest: (a, b) => byDate(b) - byDate(a) || a.word.localeCompare(b.word),
	oldest: (a, b) => byDate(a) - byDate(b) || a.word.localeCompare(b.word),
	alphabet: (a, b) => a.word.localeCompare(b.word),
};

const WORDS_CHANGED_EVENT = "vocabulary:words-changed";

const loadUserData = async (user: UserProfile): Promise<UserData> => {
	const [roles, subscription, statistics, streak, activity, { words, pages }] =
		await Promise.all([
			getRoles(),
			getSubscription(),
			getStatistics(),
			getStreak(),
			getActivity(),
			getFirstWords(user.userId),
			syncProgress(user.userId),
		]);

	return { user, roles, subscription, statistics, streak, activity, words, wordPages: pages };
};

const App = () => {
	useLanguage();

	const [signedIn, setSignedIn] = useState(hasSession);
	const [googleAnswer, setGoogleAnswer] = useState(takeGoogleAnswer);
	const [data, setData] = useState<UserData | null>(null);
	const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [attempt, setAttempt] = useState(0);

	useEffect(
		() =>
			onSessionEnd(() => {
				setSignedIn(false);
				setData(null);
				setUnconfirmedEmail(null);
			}),
		[],
	);

	useEffect(() => {
		if (!signedIn) return;

		let cancelled = false;

		setError(null);

		const load = async () => {
			const user = await getProfile();

			if (cancelled) return;

			if (!user.emailConfirmed) {
				setUnconfirmedEmail(user.email);
				return;
			}

			const loaded = await loadUserData(user);

			if (!cancelled) setData(loaded);
		};

		load().catch((reason) => {
			if (cancelled) return;

			setError(
				reason instanceof ApiError ?
					reason.message
				:	t("main.loadFailed"),
			);
		});

		return () => {
			cancelled = true;
		};
	}, [signedIn, attempt]);

	const userId = data?.user.userId;
	const wordPages = data?.wordPages ?? 1;

	useEffect(() => {
		if (userId) return startLive();
	}, [userId]);

	useEffect(() => {
		if (!userId || wordPages < 2) return;

		let cancelled = false;

		getOtherWords(userId, wordPages).then(
			(others) => {
				if (!cancelled) setData((current) => current && { ...current, words: joinWords(current.words, others) });
			},
			(reason) => {
				if (!cancelled) setError(reason instanceof ApiError ? reason.message : t("main.loadFailed"));
			},
		);

		return () => {
			cancelled = true;
		};
	}, [userId, wordPages, attempt]);

	useEffect(() => {
		if (!userId) return;

		const reloadWords = () => {
			getWords(userId).then(
				(words) => setData((current) => current && { ...current, words }),
				() => {},
			);
		};

		window.addEventListener(WORDS_CHANGED_EVENT, reloadWords);

		return () => window.removeEventListener(WORDS_CHANGED_EVENT, reloadWords);
	}, [userId]);

	const pictureLimitReached = useSyncExternalStore(onPictureLimitChange, isPictureLimitReached);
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
	}, [userId, words, roles, pictureLimitReached]);

	const sendPendingActivity = (id: string) =>
		sendActivity(id, (statistics, day) =>
			setData(
				(current) =>
					current && {
						...current,
						statistics,
						streak: statistics.currentStreak,
						activity: { ...current.activity, [day]: (current.activity[day] ?? 0) + 1 },
					},
			),
		);

	useEffect(() => {
		if (!userId) return;

		const send = () => void sendPendingActivity(userId);

		send();
		window.addEventListener("online", send);

		return () => window.removeEventListener("online", send);
	}, [userId]);

	const handleActivity = (action: ActivityAction) => {
		if (!userId) return;

		addActivity(userId, action);
		void sendPendingActivity(userId);
	};

	const handleUpdateProfile = async (update: ProfileUpdate) => {
		const user = await updateProfile(update);

		setData((current) => current && { ...current, user });
	};

	const reloadProfile = async () => {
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

	if (!signedIn) {
		return (
			<AuthForm
				googleAnswer={googleAnswer}
				onGoogleAnswerUsed={() => setGoogleAnswer(null)}
				onSuccess={() => setSignedIn(true)}
			/>
		);
	}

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

	if (unconfirmedEmail) {
		return (
			<ConfirmEmail
				email={unconfirmedEmail}
				onConfirmed={() => {
					setUnconfirmedEmail(null);
					setAttempt((current) => current + 1);
				}}
			/>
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
			onProfileChanged={reloadProfile}
			onWordSaved={handleWordSaved}
			onWordDeleted={handleWordDeleted}
			onActivity={handleActivity}
		/>
	);
};

void startLanguage().then(() => createRoot(root!).render(<App />));
