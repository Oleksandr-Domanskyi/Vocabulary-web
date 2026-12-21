import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";

import { ApiError } from "../../api/client";
import { redrawPicture } from "../../api/pictures";
import { getPublicProfile } from "../../api/users";
import { deleteWord, getUserWords, getWord, type UserWordsPage } from "../../api/vocabulary";
import ConfirmDialog from "../Dialog/ConfirmDialog";
import type { Word } from "../WordCard/WordCard";
import WordForm from "../WordForm/WordForm";
import WordImage from "../WordImage/WordImage";
import WordModal from "../WordModal/WordModal";
import Pager from "./Pager";
import { formatAddedDate, formatFullDate } from "../../utils/date";

import formStyles from "../../../styles/Form.module.css";
import toolbarStyles from "../../layout/Toolbar.module.css";
import styles from "./UserWords.module.css";
import { getLanguage, t } from "../../i18n";

const SEARCH_DELAY_MS = 300;

export interface WordOwner {
	id: string;
	name: string;
}

export interface UserWordsStart {
	owner?: WordOwner;
	wordId?: string;
}

interface UserWordsProps {
	start: UserWordsStart;
	onSaved: (word: Word) => void;
	onDeleted: (id: string) => void;
	onConnectAi: () => void;
}

const messageOf = (reason: unknown) => {
	if (!(reason instanceof ApiError)) throw reason;

	return reason.status === 404 ? t("userWords.gone") : reason.message;
};

const UserWords = ({ start, onSaved, onDeleted, onConnectAi }: UserWordsProps) => {
	const [search, setSearch] = useState("");
	const [owner, setOwner] = useState<WordOwner | null>(null);
	const [page, setPage] = useState(1);
	const [found, setFound] = useState<UserWordsPage | null>(null);
	const [names, setNames] = useState<Record<string, string>>({});
	const [error, setError] = useState<string | null>(null);

	const [selected, setSelected] = useState<Word | null>(null);
	const [editedWordId, setEditedWordId] = useState<string | null>(null);
	const [wordToDelete, setWordToDelete] = useState<Word | null>(null);

	const words = found?.words ?? [];
	const ownerId = owner?.id;
	const language = getLanguage();

	const changeSearch = (next: string) => {
		setSearch(next);
		setPage(1);
		setError(null);
	};

	const showOwner = (next: WordOwner | null) => {
		setOwner(next);
		changeSearch("");
	};

	useEffect(() => {
		let cancelled = false;

		showOwner(start.owner ?? null);
		setSelected(null);

		if (start.wordId) {
			getWord(start.wordId).then(
				(word) => !cancelled && setSelected(word),
				(reason) => !cancelled && setError(messageOf(reason)),
			);
		}

		return () => {
			cancelled = true;
		};
	}, [start]);

	useEffect(() => {
		let cancelled = false;

		const load = () =>
			getUserWords(search, ownerId, page).then(
				(next) => !cancelled && setFound(next),
				(reason) => !cancelled && setError(messageOf(reason)),
			);

		const timer = window.setTimeout(load, search ? SEARCH_DELAY_MS : 0);

		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [search, ownerId, page]);

	useEffect(() => {
		const shown = selected ? [selected, ...words] : words;
		const unknown = new Set(shown.map((word) => word.userId).filter((id) => id !== null && !(id in names)) as string[]);

		unknown.forEach((id) => {
			getPublicProfile(id).then(
				({ userName }) => setNames((current) => ({ ...current, [id]: userName })),
				() => {},
			);
		});
	}, [found, selected]);

	const nameOf = (word: Word) =>
		word.userId === null ? t("userWords.common") : (names[word.userId] ?? "…");

	const handleSaved = (saved: Word) => {
		setFound((current) => current && { ...current, words: current.words.map((word) => (word.id === saved.id ? saved : word)) });
		setSelected((current) => (current?.id === saved.id ? saved : current));
		onSaved(saved);
	};

	const handleDeleted = (id: string) => {
		setFound(
			(current) => current && { ...current, words: current.words.filter((word) => word.id !== id), totalCount: current.totalCount - 1 },
		);
		setSelected(null);
		onDeleted(id);
	};

	const index = selected ? words.findIndex((word) => word.id === selected.id) : -1;
	const previous = words[index - 1];
	const next = index === -1 ? undefined : words[index + 1];

	return (
		<>
			<div className={toolbarStyles.toolbar}>
				<label className={toolbarStyles.search}>
					<Search size={18} aria-hidden="true" />

					<input
						type="search"
						value={search}
						onChange={(event) => changeSearch(event.target.value)}
						placeholder={t("toolbar.searchPlaceholder")}
						aria-label={t("toolbar.search")}
						maxLength={100}
					/>

					{search && (
						<button
							type="button"
							className={toolbarStyles.clear}
							onClick={() => changeSearch("")}
							aria-label={t("toolbar.clearSearch")}>
							<X size={16} />
						</button>
					)}
				</label>

				<p className={toolbarStyles.result} role="status">
					{owner && <strong className={styles.owner}>{owner.name}</strong>}
					{found && t("toolbar.found", { count: found.totalCount })}
					{owner && (
						<button type="button" className={formStyles.linkButton} onClick={() => showOwner(null)}>
							{t("userWords.showAll")}
						</button>
					)}
				</p>
			</div>

			{error && (
				<p className={`${formStyles.error} ${styles.message}`} role="alert">
					{error}
				</p>
			)}

			{!found && !error && (
				<p className={formStyles.hint} role="status">
					{t("common.loading")}
				</p>
			)}

			{found?.words.length === 0 && <p className={formStyles.hint}>{t("userWords.empty")}</p>}

			<ul className={styles.list}>
				{words.map((word) => (
					<li key={word.id} className={styles.row}>
						<WordImage word={word} className={styles.image} />

						<button type="button" className={styles.word} onClick={() => setSelected(word)}>
							{word.word}
						</button>

						<span className={styles.translation}>{word.translation || "—"}</span>

						<button
							type="button"
							className={styles.ownerButton}
							title={t("userWords.ofUser", { name: nameOf(word) })}
							onClick={() => showOwner({ id: word.userId!, name: nameOf(word) })}>
							{nameOf(word)}
						</button>

						<time className={styles.added} dateTime={word.createdAt} title={formatFullDate(word.createdAt, language)}>
							{formatAddedDate(word.createdAt, language)}
						</time>
					</li>
				))}
			</ul>

			{found && <Pager page={page} pages={found.pages} onChange={setPage} />}

			{selected && (
				<WordModal
					word={selected}
					ownerName={nameOf(selected)}
					onEdit={() => setEditedWordId(selected.id)}
					onRedraw={() => redrawPicture(selected, handleSaved)}
					onDelete={() => setWordToDelete(selected)}
					onConnectAi={onConnectAi}
					onClose={() => setSelected(null)}
					onPrevious={() => previous && setSelected(previous)}
					onNext={() => next && setSelected(next)}
					hasPrevious={!!previous}
					hasNext={!!next}
				/>
			)}

			{editedWordId && <WordForm wordId={editedWordId} onSaved={handleSaved} onClose={() => setEditedWordId(null)} />}

			{wordToDelete && (
				<ConfirmDialog
					title={t("main.deleteTitle", { word: wordToDelete.word })}
					text={t("main.deleteText")}
					confirmLabel={t("common.delete")}
					onConfirm={async () => {
						await deleteWord(wordToDelete);
						handleDeleted(wordToDelete.id);
					}}
					onClose={() => setWordToDelete(null)}
				/>
			)}
		</>
	);
};

export default UserWords;
