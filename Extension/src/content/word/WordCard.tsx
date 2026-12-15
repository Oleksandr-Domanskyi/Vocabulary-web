import { useState, type CSSProperties, type ReactNode } from "react";
import { ArrowLeft, Check, ChevronDown, ExternalLink, Languages, X } from "lucide-react";

import type { AiConnection } from "../../shared/aiKey";
import { background } from "../../shared/messages";
import { EXAMPLE_COUNT, LANGUAGES, WORD_TYPES, type Language, type WordDraft } from "../../shared/vocabulary";
import ExamplePager from "./ExamplePager";
import SpeakButton from "../ui/SpeakButton";
import StatusIndicator from "../ui/StatusIndicator";
import { useWordEntry } from "./useWordEntry";
import { t } from "../../shared/i18n";

interface WordCardProps {
	phrase: string;
	context: string;
	before: string[];
	language: Language;
	signedIn: boolean;
	ai: AiConnection | null;
	picker: ReactNode;
	onBack: (() => void) | null;
	onTranslateText: (() => void) | null;
	onLanguageChange: (language: Language) => void;
	onClose: () => void;
	onAdded?: (word: string) => void;
	onSavedView?: (() => void) | null;
}

type Extra = "examples" | "dictionaries";

const SIGN_IN_NOTE = () => t("word.signInNote");
const FILL_NOTE = () => t("word.fillNote");
const PROPER_NAME_NOTE = () => t("word.properNameNote");

const findMissing = (draft: WordDraft) => {
	const filled = draft.examples.filter((example) => example.sentence.trim() && example.translation.trim()).length;

	return [
		!draft.transcription.trim() && t("word.missingTranscription"),
		!draft.wordType && t("word.missingType"),
		!draft.level && t("word.missingLevel"),
		!draft.translation.trim() && t("word.missingTranslation"),
		!draft.definition.trim() && t("word.missingDefinition"),
		!draft.translatedDefinition.trim() && t("word.missingTranslatedDefinition"),
		filled < EXAMPLE_COUNT && t("word.missingExamples", { filled, total: EXAMPLE_COUNT }),
	].filter((item): item is string => Boolean(item));
};

const reveal = (index: number) => ({ "--i": index }) as CSSProperties;

const Skeleton = ({ width, tall = false }: { width: string; tall?: boolean }) => (
	<span className={tall ? "skeleton tall" : "skeleton"} style={{ width }} aria-hidden="true" />
);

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
	onAdded,
	onSavedView = null,
}: WordCardProps) => {
	const { draft, loading, source, warnings, notes, properName, inflection, changeLanguage } = useWordEntry(
		phrase,
		context,
		before,
		language,
		ai,
	);

	const [statusOpen, setStatusOpen] = useState(false);
	const [detailsOpen, setDetailsOpen] = useState(false);
	const [extra, setExtra] = useState<Extra | null>(null);
	const [addError, setAddError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const [added, setAdded] = useState(false);

	const missing = loading || properName ? [] : findMissing(draft);

	const problems = [
		...(addError ? [addError] : []),
		...warnings,
		...(properName ? [PROPER_NAME_NOTE()] : []),
		...(missing.length > 0 ? [t("word.missing", { parts: missing.join(", "), note: FILL_NOTE() })] : []),
		...(signedIn ? [] : [SIGN_IN_NOTE()]),
	];

	const handleAdd = async () => {
		if (added) return onClose();
		if (!signedIn) return void background.call("openOptions", {});

		setSaving(true);
		setAddError(null);

		try {
			await background.call("addWord", { draft });
			setAdded(true);
			onAdded?.(draft.word);
		} catch (error) {
			setAddError((error as Error).message);
			setStatusOpen(true);
		} finally {
			setSaving(false);
		}
	};

	const tense = inflection?.tense ?? null;

	const hint = onSavedView
		? t("saved.contextNote")
		: loading || added || !signedIn
			? null
			: properName
				? PROPER_NAME_NOTE()
				: missing.length > 0
					? t("word.missingShort", { parts: missing.join(", ") })
					: null;

	const examples = draft.examples.filter((example) => example.sentence.trim());
	const extras: { id: Extra; label: string }[] = [
		...(examples.length > 0 ? [{ id: "examples" as const, label: t("word.examplesCount", { count: examples.length }) }] : []),
		...(draft.dictionaries.length > 0 ? [{ id: "dictionaries" as const, label: t("word.dictionaries") }] : []),
	];

	return (
		<div className={loading ? "word-card loading" : "word-card"} aria-busy={loading}>
			{onSavedView ? (
				<button className="back-button" type="button" onClick={onSavedView}>
					<ArrowLeft size={14} aria-hidden="true" />
					{t("saved.backToCard")}
				</button>
			) : (
				onBack && (
					<button className="back-button" type="button" onClick={onBack}>
						<ArrowLeft size={14} aria-hidden="true" />
						{t("word.toText")}
					</button>
				)
			)}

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
						texts={{ source: t("word.filled"), fine: t("word.fine") }}
					/>

					<button className="icon-button" type="button" aria-label={t("card.close")} onClick={onClose}>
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
					<>
						<span className="phonetic" data-field="transcription">
							{draft.transcription}
						</span>
						<SpeakButton text={draft.word} />
					</>
				)}
			</div>

			{!loading && inflection && (
				<p className="inflection reveal" style={reveal(0)} data-field="inflection">
					{t("word.inText")} <b>{inflection.text}</b>
					{tense && (
						<>
							{" · "}
							<span className="tense" data-field="tense" title={t(tense.hint)}>
								{tense.name}
							</span>
							<span className="tense-hint"> — {t(tense.hint)}</span>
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
							{t("word.properName")}
						</span>
					</span>
				) : (
					<span className="badges reveal" style={reveal(0)}>
						<span
							className={draft.wordType ? "badge" : "badge unknown"}
							data-field="wordType"
							title={draft.wordType ? t("word.partOfSpeech") : t("word.partOfSpeechUnknown")}>
							{draft.wordType ? WORD_TYPES[draft.wordType] : t("word.partOfSpeechMissing")}
						</span>
						<span
							className={draft.level ? "badge" : "badge unknown"}
							data-field="level"
							title={draft.level ? t("word.levelTitle") : t("word.levelUnknown")}>
							{draft.level ?? t("word.levelMissing")}
						</span>
					</span>
				)}

				<select
					className="language"
					name="language"
					aria-label={t("word.language")}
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
							{t("word.more")}
						</button>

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
									<p className="no-definition">{t("word.noDefinition")}</p>
								)}

								{extras.length > 0 && (
									<div className="extras" role="group" aria-label={t("word.extras")}>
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
									<nav className="sources" aria-label={t("word.sources")}>
										{draft.dictionaries.map((dictionary) => (
											<a
												key={dictionary.url}
												href={dictionary.url}
												target="_blank"
												rel="noreferrer"
												title={t("word.sourceTitle", { word: draft.word, dictionary: dictionary.name })}>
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

			{hint && (
				<p className={onSavedView ? "add-hint" : "add-hint warning"} data-field="hint">
					{hint}
				</p>
			)}

			<footer className="footer">
				{onTranslateText ? (
					<button className="link-action" type="button" onClick={onTranslateText}>
						<Languages size={15} aria-hidden="true" />
						{t("word.translateParagraph")}
					</button>
				) : (
					<span />
				)}

				<div className="actions">
					{!onSavedView && (
						<button className="button" type="button" onClick={onClose}>
							{t("card.close")}
						</button>
					)}
					{onSavedView ? (
						<button className="button primary" type="button" onClick={() => void background.call("openSite", {})}>
							<ExternalLink size={15} aria-hidden="true" />
							{t("saved.open")}
						</button>
					) : (
					<button
						className={added ? "button primary added" : "button primary"}
						type="button"
						title={missing.length > 0 ? t("word.incompleteTitle") : undefined}
						disabled={loading || saving || properName || (missing.length > 0 && signedIn)}
						onClick={handleAdd}>
						{added && <Check size={16} aria-hidden="true" />}
						{added ? t("word.added") : signedIn ? t("word.add") : t("word.signIn")}
					</button>
					)}
				</div>
			</footer>
		</div>
	);
};

export default WordCard;
