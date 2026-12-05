import { useState, type CSSProperties, type ReactNode } from "react";
import { ArrowLeft, Check, ChevronDown, ExternalLink, Languages, X } from "lucide-react";

import type { AiConnection } from "../../shared/aiKey";
import { background } from "../../shared/messages";
import { EXAMPLE_COUNT, LANGUAGES, WORD_TYPES, type Language, type WordDraft } from "../../shared/vocabulary";
import ExamplePager from "./ExamplePager";
import StatusIndicator from "../ui/StatusIndicator";
import { useWordEntry } from "./useWordEntry";

interface WordCardProps {
	phrase: string;
	context: string;
	/** The words of the sentence right before the phrase: they tell the tense. */
	before: string[];
	language: Language;
	signedIn: boolean;
	ai: AiConnection | null;
	/** The sentence with the word, at the top of the card. */
	picker: ReactNode;
	/** Back to the text the word was picked from. */
	onBack: (() => void) | null;
	/** To the translation of the whole paragraph. */
	onTranslateText: (() => void) | null;
	onLanguageChange: (language: Language) => void;
	onClose: () => void;
}

type Extra = "examples" | "dictionaries";

const SIGN_IN_NOTE = "Чтобы добавлять слова, откройте сайт Vocabulary и войдите или войдите в настройках расширения.";
const FILL_NOTE =
	"Чтобы слово заполнялось полностью, подключите ключ нейросети на сайте (профиль → «Нейросеть») или скачайте нейросеть Chrome в настройках расширения.";
const PROPER_NAME_NOTE = "Похоже на имя собственное: такие слова в словарь не добавляются.";

/** What the word lacks to be added: every part of a word is required. */
const findMissing = (draft: WordDraft) => {
	const filled = draft.examples.filter((example) => example.sentence.trim() && example.translation.trim()).length;

	return [
		!draft.transcription.trim() && "транскрипции",
		!draft.wordType && "части речи",
		!draft.level && "уровня",
		!draft.translation.trim() && "перевода",
		!draft.definition.trim() && "определения",
		!draft.translatedDefinition.trim() && "перевода определения",
		filled < EXAMPLE_COUNT && `примеров (есть ${filled} из ${EXAMPLE_COUNT})`,
	].filter((item): item is string => Boolean(item));
};

/** Sections appear one after another; --i is the place in that order. */
const reveal = (index: number) => ({ "--i": index }) as CSSProperties;

const Skeleton = ({ width, tall = false }: { width: string; tall?: boolean }) => (
	<span className={tall ? "skeleton tall" : "skeleton"} style={{ width }} aria-hidden="true" />
);

/** "Oxford Learner's Dictionaries" → "Oxford Learner's": enough to recognize it. */
const shortName = (name: string) => name.replace(/\s+(Dictionary|Dictionaries)$/, "");

const WordCard = ({
	phrase,
	context,
	before,
	language,
	signedIn,
	ai,
	picker,
	onBack,
	onTranslateText,
	onLanguageChange,
	onClose,
}: WordCardProps) => {
	const { draft, loading, source, warnings, notes, properName, inflection, changeLanguage } = useWordEntry(
		phrase,
		context,
		before,
		language,
		ai,
	);

	const [statusOpen, setStatusOpen] = useState(false);
	// Folded, and inside one extra at a time, so that the card stays within the screen.
	const [detailsOpen, setDetailsOpen] = useState(false);
	const [extra, setExtra] = useState<Extra | null>(null);
	const [addError, setAddError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const [added, setAdded] = useState(false);

	const missing = loading || properName ? [] : findMissing(draft);

	const problems = [
		...(addError ? [addError] : []),
		...warnings,
		...(properName ? [PROPER_NAME_NOTE] : []),
		...(missing.length > 0 ? [`Не хватает ${missing.join(", ")}. ${FILL_NOTE}`] : []),
		...(signedIn ? [] : [SIGN_IN_NOTE]),
	];

	const handleAdd = async () => {
		if (added) return onClose();
		if (!signedIn) return void background.call("openOptions", {});

		setSaving(true);
		setAddError(null);

		try {
			await background.call("addWord", { draft });
			setAdded(true);
		} catch (error) {
			// The panel of the warning icon explains what happened.
			setAddError((error as Error).message);
			setStatusOpen(true);
		} finally {
			setSaving(false);
		}
	};

	const tense = inflection?.tense ?? null;

	const examples = draft.examples.filter((example) => example.sentence.trim());
	const extras: { id: Extra; label: string }[] = [
		...(examples.length > 0 ? [{ id: "examples" as const, label: `Примеры · ${examples.length}` }] : []),
		...(draft.dictionaries.length > 0 ? [{ id: "dictionaries" as const, label: "Словари" }] : []),
	];

	return (
		<div className={loading ? "word-card loading" : "word-card"} aria-busy={loading}>
			{onBack && (
				<button className="back-button" type="button" onClick={onBack}>
					<ArrowLeft size={14} aria-hidden="true" />
					К тексту
				</button>
			)}

			{/* The text comes first: the word is understood from its sentence. */}
			<header className="head context-head">
				<div className="context">{picker}</div>

				<div className="head-icons">
					<StatusIndicator
						loading={loading}
						source={source}
						problems={problems}
						notes={notes}
						open={statusOpen}
						onOpenChange={setStatusOpen}
						texts={{ source: "Заполнено:", fine: "Всё в порядке, слово можно добавлять." }}
					/>

					<button className="icon-button" type="button" aria-label="Закрыть" onClick={onClose}>
						<X size={18} aria-hidden="true" />
					</button>
				</div>
			</header>

			<div className="heading">
				<h2 className="title" data-field="word">
					{draft.word}
				</h2>
				{loading ? (
					<Skeleton width="80px" />
				) : (
					<span className="phonetic" data-field="transcription">
						{draft.transcription}
					</span>
				)}
			</div>

			{/* The word is shown in its dictionary form; the form of the text stays in view. */}
			{!loading && inflection && (
				<p className="inflection reveal" style={reveal(0)} data-field="inflection">
					В тексте: <b>{inflection.text}</b>
					{tense && (
						<>
							{" · "}
							<span className="tense" data-field="tense" title={tense.hint}>
								{tense.name}
							</span>
							<span className="tense-hint"> — {tense.hint}</span>
						</>
					)}
				</p>
			)}

			<div className="meta">
				{loading ? (
					<Skeleton width="110px" />
				) : properName ? (
					<span className="badges reveal" style={reveal(0)}>
						<span className="badge" data-field="wordType">
							имя собственное
						</span>
					</span>
				) : (
					<span className="badges reveal" style={reveal(0)}>
						{/* Unknown is said as unknown, never guessed. */}
						<span
							className={draft.wordType ? "badge" : "badge unknown"}
							data-field="wordType"
							title={draft.wordType ? "Часть речи" : "Часть речи неизвестна"}>
							{draft.wordType ? WORD_TYPES[draft.wordType] : "часть речи ?"}
						</span>
						<span
							className={draft.level ? "badge" : "badge unknown"}
							data-field="level"
							title={draft.level ? "Уровень по шкале CEFR" : "Этого слова нет в списке уровней CEFR"}>
							{draft.level ?? "уровень ?"}
						</span>
					</span>
				)}

				<select
					className="language"
					name="language"
					aria-label="Язык перевода"
					value={draft.language}
					disabled={loading || saving || added}
					onChange={(event) => {
						const next = event.target.value as Language;

						onLanguageChange(next);
						changeLanguage(next);
					}}>
					{(Object.keys(LANGUAGES) as Language[]).map((code) => (
						<option key={code} value={code}>
							{LANGUAGES[code]}
						</option>
					))}
				</select>
			</div>

			{loading ? (
				<div className="skeletons">
					<Skeleton width="50%" tall />
					<Skeleton width="100%" />
				</div>
			) : (
				// Keyed by the language, so that a new translation appears anew.
				<div className="content" key={draft.language}>
					<p className="translation reveal" style={reveal(1)} data-field="translation">
						{draft.translation}
					</p>

					<div className={detailsOpen ? "disclosure details open reveal" : "disclosure details reveal"} style={reveal(2)}>
						<button
							className="disclosure-toggle"
							type="button"
							aria-expanded={detailsOpen}
							onClick={() => setDetailsOpen(!detailsOpen)}>
							<ChevronDown size={15} aria-hidden="true" />
							Подробнее
						</button>

						{/* The grid row grows from 0 to the content: a smooth open without measuring. */}
						<div className="disclosure-body">
							<div>
								{draft.definition ? (
									<div className="definition">
										<p data-field="definition">{draft.definition}</p>
										<p className="translated" data-field="translatedDefinition">
											{draft.translatedDefinition}
										</p>
									</div>
								) : (
									<p className="no-definition">Определения в словарях нет.</p>
								)}

								{extras.length > 0 && (
									<div className="extras" role="group" aria-label="Ещё о слове">
										{extras.map((item) => (
											<button
												key={item.id}
												className="pill"
												type="button"
												aria-pressed={extra === item.id}
												onClick={() => setExtra(extra === item.id ? null : item.id)}>
												{item.label}
											</button>
										))}
									</div>
								)}

								{extra === "examples" && <ExamplePager examples={examples} word={draft.word} />}

								{extra === "dictionaries" && (
									<nav className="sources" aria-label="Статья о слове в словарях">
										{draft.dictionaries.map((dictionary) => (
											<a
												key={dictionary.url}
												href={dictionary.url}
												target="_blank"
												rel="noreferrer"
												title={`Статья «${draft.word}» в ${dictionary.name}`}>
												{shortName(dictionary.name)}
												<ExternalLink size={12} aria-hidden="true" />
											</a>
										))}
									</nav>
								)}
							</div>
						</div>
					</div>
				</div>
			)}

			<footer className="footer">
				{onTranslateText ? (
					<button className="link-action" type="button" onClick={onTranslateText}>
						<Languages size={15} aria-hidden="true" />
						Перевести абзац
					</button>
				) : (
					<span />
				)}

				<div className="actions">
					<button className="button" type="button" onClick={onClose}>
						Закрыть
					</button>
					<button
						className={added ? "button primary added" : "button primary"}
						type="button"
						title={missing.length > 0 ? "Слово заполнено не полностью: подробности у значка вверху" : undefined}
						disabled={loading || saving || properName || (missing.length > 0 && signedIn)}
						onClick={handleAdd}>
						{added && <Check size={16} aria-hidden="true" />}
						{added ? "Добавлено" : signedIn ? "Добавить" : "Войти"}
					</button>
				</div>
			</footer>
		</div>
	);
};

export default WordCard;
