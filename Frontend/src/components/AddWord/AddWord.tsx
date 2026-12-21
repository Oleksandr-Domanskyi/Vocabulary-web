import { useEffect, useRef, useState, type FormEvent } from "react";

import { ApiError } from "../../api/client";
import { isModelUnavailable, newWordErrorMessage, writeNewWord } from "../../api/newWord";
import { createWord } from "../../api/vocabulary";
import { TRANSLATION_LANGUAGES, type TranslationLanguage } from "../../utils/preferences";
import Dialog from "../Dialog/Dialog";
import type { Word } from "../WordCard/WordCard";

import formStyles from "../../../styles/Form.module.css";
import dialogStyles from "../Dialog/Dialog.module.css";
import styles from "./AddWord.module.css";
import { t } from "../../i18n";

interface AddWordProps {
	userId: string;
	language: TranslationLanguage;
	words: Word[];
	canCreateCommon: boolean;
	onAdded: (word: Word) => void;
	onConnectAi: () => void;
	onClose: () => void;
}

interface Problem {
	text: string;
	offersKey: boolean;
}

const toKey = (word: string) => word.trim().replace(/\s+/g, " ").toLowerCase();

const AddWord = ({ userId, language, words, canCreateCommon, onAdded, onConnectAi, onClose }: AddWordProps) => {
	const [text, setText] = useState("");
	const [isCommon, setIsCommon] = useState(false);
	const [writing, setWriting] = useState(false);
	const [problem, setProblem] = useState<Problem | null>(null);
	const closed = useRef(false);

	useEffect(() => {
		closed.current = false;

		return () => {
			closed.current = true;
		};
	}, []);

	const isSaved = (word: string) => {
		const saved = words.some((item) => toKey(item.word) === toKey(word));

		if (saved) setProblem({ text: t("addWord.exists", { word: word.trim() }), offersKey: false });

		return saved;
	};

	const handleSubmit = async (event: FormEvent) => {
		event.preventDefault();

		if (writing || isSaved(text)) return;

		setProblem(null);
		setWriting(true);

		try {
			const draft = await writeNewWord(text.trim(), language);

			if (closed.current || isSaved(draft.word)) return;

			onAdded(await createWord(draft, isCommon ? null : userId));
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			setProblem({ text: newWordErrorMessage(error), offersKey: isModelUnavailable(error) });
		} finally {
			setWriting(false);
		}
	};

	return (
		<Dialog title={t("form.newTitle")} onClose={onClose}>
			<form className={styles.form} onSubmit={handleSubmit}>
				<p className={formStyles.hint}>{t("addWord.hint", { language: TRANSLATION_LANGUAGES[language] })}</p>

				<label className={formStyles.field}>
					{t("addWord.word")}
					<input
						className={formStyles.input}
						value={text}
						onChange={(event) => {
							setText(event.target.value);
							setProblem(null);
						}}
						placeholder="serendipity, give up"
						lang="en"
						maxLength={100}
						autoCapitalize="none"
						autoComplete="off"
						readOnly={writing}
						autoFocus
						required
					/>
				</label>

				{canCreateCommon && (
					<label className={styles.checkbox}>
						<input type="checkbox" checked={isCommon} onChange={(event) => setIsCommon(event.target.checked)} />
						{t("form.common")}
					</label>
				)}

				{writing && (
					<p className={formStyles.hint} role="status">
						{t("addWord.writing")}
					</p>
				)}

				{problem && (
					<p className={formStyles.error} role="alert">
						{problem.text}
					</p>
				)}

				{problem?.offersKey && (
					<button type="button" className={formStyles.linkButton} onClick={onConnectAi}>
						{t("pictures.connect")}
					</button>
				)}

				<div className={dialogStyles.actions}>
					<button type="button" className={formStyles.secondaryButton} onClick={onClose}>
						{t("common.cancel")}
					</button>

					<button type="submit" className={formStyles.primaryButton} disabled={writing || !text.trim()}>
						{t("addWord.add")}
					</button>
				</div>
			</form>
		</Dialog>
	);
};

export default AddWord;
