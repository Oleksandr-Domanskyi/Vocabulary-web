import { createRoot } from "react-dom/client";
import { useEffect, useMemo, useState } from "react";

import Header from "./layout/Header";
import Toolbar from "./layout/Toolbar";
import CardCollection from "./layout/CardCollection";
import type { ViewMode } from "./layout/CardCollection";
import Deck from "./layout/Deck";
import WordModal from "./components/WordModal/WordModal";
import WordPanel from "./components/WordPanel/WordPanel";
import Hero from "./layout/Hero";
import SideBar from "./layout/SideBar";

import type { Word, WordStatus } from "./components/WordCard/WordCard";

import type { LevelFilter, StatusFilter } from "./layout/Toolbar";

import type { SidebarPage } from "./layout/SideBar";

import AuthForm from "./components/AuthForm/AuthForm";
import ConfirmDialog from "./components/Dialog/ConfirmDialog";
import WordForm from "./components/WordForm/WordForm";
import CenteredCard from "./layout/CenteredCard";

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
import { deleteWord, getWords } from "./api/vocabulary";
import {
	clearProgress,
	getStreakLength,
	mergeActivity,
	useProgress,
} from "./hooks/useProgress";
import { getDateKey } from "./utils/date";

import formStyles from "../styles/Form.module.css";
import styles from "../styles/Main.module.css";

const root = document.getElementById("root");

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
	const { known, unknown, favorites, archived } = progress;
	const { changeStatus, toggleFavorite, toggleArchive } = progress;

	const [dismissed, setDismissed] = useState<Set<string>>(new Set());

	const [search, setSearch] = useState("");
	const [levelFilter, setLevelFilter] = useState<LevelFilter>("all");
	const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
	const [activePage, setActivePage] = useState<SidebarPage>("all");

	const [selectedWordId, setSelectedWordId] = useState<string | null>(null);

	// The word being edited, or null for a new one.
	const [editor, setEditor] = useState<{ wordId: string | null } | null>(null);
	const [wordToDelete, setWordToDelete] = useState<Word | null>(null);

	const [viewMode, setViewMode] = useState<ViewMode>("deck");

	const isAdmin = roles.includes("Admin");

	// The backend lets anyone change any word, so this is only a UI restriction.
	const canManage = (word: Word) => word.userId === user.userId || isAdmin;

	const getWordStatus = (id: string): WordStatus => {
		if (known.has(id)) return "known";
		if (unknown.has(id)) return "unknown";
		return "unseen";
	};

	const availableWords = useMemo(
		() => words.filter((word) => !dismissed.has(word.id)),
		[words, dismissed],
	);

	const filteredWords = useMemo(() => {
		const query = search.trim().toLocaleLowerCase();

		return availableWords.filter((word) => {
			const id = word.id;
			const isArchived = archived.has(id);
			const status = getWordStatus(id);

			// Sidebar category
			let matchesPage = false;

			switch (activePage) {
				case "all":
					matchesPage = !isArchived || statusFilter === "archived";
					break;
				case "learning":
					matchesPage = !isArchived && status === "unknown";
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
			}

			if (!matchesPage) return false;

			// Level
			const matchesLevel = levelFilter === "all" || word.level === levelFilter;

			if (!matchesLevel) return false;

			// Toolbar status
			let matchesStatus = false;

			switch (statusFilter) {
				case "all":
					matchesStatus = true;
					break;
				case "unseen":
					matchesStatus = status === "unseen";
					break;
				case "known":
					matchesStatus = status === "known";
					break;
				case "unknown":
					matchesStatus = status === "unknown";
					break;
				case "favorites":
					matchesStatus = favorites.has(id);
					break;
				case "archived":
					matchesStatus = isArchived;
					break;
			}

			if (!matchesStatus) return false;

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
		});
	}, [
		availableWords,
		search,
		levelFilter,
		statusFilter,
		activePage,
		known,
		unknown,
		favorites,
		archived,
	]);

	const counts = useMemo(() => {
		const activeWords = availableWords.filter((word) => !archived.has(word.id));

		return {
			total: activeWords.length,
			learning: activeWords.filter((word) => unknown.has(word.id)).length,
			known: activeWords.filter((word) => known.has(word.id)).length,
			knownToday: activeWords.filter(
				(word) => progress.knownDates[word.id] === getDateKey(new Date()),
			).length,
			favorites: activeWords.filter((word) => favorites.has(word.id)).length,
			archived: availableWords.filter((word) => archived.has(word.id)).length,
		};
	}, [availableWords, known, unknown, favorites, archived]);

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

	const dismissWord = (id: string) => {
		const currentIndex = filteredWords.findIndex((word) => word.id === id);

		if (currentIndex === -1) return;

		const next = filteredWords[currentIndex + 1];
		const previous = filteredWords[currentIndex - 1];

		setDismissed((current) => {
			const updated = new Set(current);
			updated.add(id);
			return updated;
		});

		setSelectedWordId((next ?? previous)?.id ?? null);
	};

	const resetFilters = () => {
		setSearch("");
		setLevelFilter("all");
		setStatusFilter("all");
	};

	const navigate = (page: SidebarPage) => {
		setActivePage(page);
		setStatusFilter("all");
		setSelectedWordId(null);
	};

	const getPanelProps = (word: Word) => ({
		word,
		status: getWordStatus(word.id),
		isFavorite: favorites.has(word.id),
		isArchived: archived.has(word.id),
		onToggleFavorite: toggleFavorite,
		onStatusChange: changeStatus,
		onArchive: toggleArchive,
		onDismiss: dismissWord,
		onEdit:
			canManage(word) ? () => setEditor({ wordId: word.id }) : undefined,
		onDelete: canManage(word) ? () => setWordToDelete(word) : undefined,
	});

	return (
		<>
			<Header
				user={user}
				roles={roles}
				subscription={subscription}
				statistics={statistics}
				streak={currentStreak}
				activity={fullActivity}
				knownWords={counts.known}
				learningWords={counts.learning}
				favoriteWords={counts.favorites}
				onUpdateProfile={onUpdateProfile}
				onConfirmEmail={onConfirmEmail}
				onDeleteAccount={async () => {
					await deleteAccount();
					clearProgress(user.userId);
				}}
				onLogout={logout}
			/>

			<div className={styles.global}>
				<SideBar
					activePage={activePage}
					onNavigate={navigate}
					totalWords={counts.total}
					learningWords={counts.learning}
					knownWords={counts.known}
					favoriteWords={counts.favorites}
					archivedWords={counts.archived}
					dailyProgress={counts.knownToday}
					dailyGoal={10}
				/>

				<main className={styles.content}>
					<Hero
						page={activePage}
						dayStreak={currentStreak}
						totalWords={counts.total}
						knownWords={counts.known}
						level={statistics.level}
					/>

					<Toolbar
						search={search}
						onSearchChange={setSearch}
						levelFilter={levelFilter}
						onLevelChange={setLevelFilter}
						statusFilter={statusFilter}
						onStatusChange={setStatusFilter}
						onReset={resetFilters}
						filteredWordsCount={filteredWords.length}
						viewMode={viewMode}
						onViewModeChange={changeView}
						onAddWord={() => setEditor({ wordId: null })}
					/>

					{filteredWords.length === 0 ?
						<p className={styles.empty}>
							{words.length === 0 ?
								"Словарь пуст. Добавьте первое слово."
							:	"Здесь нет слов. Выберите другой раздел или сбросьте фильтры."}
						</p>
					: viewMode === "deck" ?
						<Deck
							words={filteredWords}
							currentId={selectedWordId}
							onSelect={setSelectedWordId}>
							{(word) => <WordPanel {...getPanelProps(word)} />}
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
					title={`Удалить слово «${wordToDelete.word}»?`}
					text="Слово удалится вместе с примерами и переводами. Вернуть его будет нельзя."
					confirmLabel="Удалить"
					onConfirm={async () => {
						await deleteWord(wordToDelete);
						onWordDeleted(wordToDelete.id);
					}}
					onClose={() => setWordToDelete(null)}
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
					:	"Не удалось загрузить данные.",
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
					Повторить
				</button>

				<button
					type="button"
					className={formStyles.linkButton}
					onClick={logout}>
					Выйти
				</button>
			</CenteredCard>
		);
	}

	if (!data) {
		return (
			<CenteredCard>
				<p role="status">Загрузка…</p>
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

createRoot(root!).render(<App />);
