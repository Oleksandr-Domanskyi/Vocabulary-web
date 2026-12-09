import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, Languages, X } from "lucide-react";

import { AI_PROVIDER_NAMES, type AiConnection } from "../../shared/aiKey";
import { LANGUAGES, type Language } from "../../shared/vocabulary";
import { onlineNote, type Source } from "../word/entry";
import { tokenize } from "../select/passage";
import StatusIndicator from "../ui/StatusIndicator";
import { prepareTranslator, translate, type Translation } from "../translator";
import { t, type MessageKey } from "../../shared/i18n";

interface TextCardProps {
	text: string;
	language: Language;
	ai: AiConnection | null;
	/** Back to the word this text was opened from. */
	onBack: (() => void) | null;
	/** A word of the original was clicked: its card opens. */
	onPickWord: (paragraph: string, wordIndex: number) => void;
	onLanguageChange: (language: Language) => void;
	onClose: () => void;
}

type View = "translation" | "bilingual";

const VIEWS: { view: View; label: MessageKey }[] = [
	{ view: "translation", label: "text.translation" },
	{ view: "bilingual", label: "text.bilingual" },
];

const sourceOf = (by: Translation["by"], ai: AiConnection | null): Source => {
	if (by === "ai" && ai) return { connected: true, label: t("text.byAi", { name: AI_PROVIDER_NAMES[ai.provider], model: ai.model }) };
	if (by === "chrome") return { connected: true, label: t("text.byChrome") };

	return { connected: false, label: t("text.byOnline") };
};

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

const plural = (count: number, one: string, few: string, many: string) => {
	const tens = count % 100;
	const units = count % 10;

	if (tens >= 11 && tens <= 14) return many;
	if (units === 1) return one;
	if (units >= 2 && units <= 4) return few;

	return many;
};

/** A neural network bills by the text and MyMemory has a daily limit: one card translates at most this much. */
const MAX_CHARS = 5000;

/** The paragraphs that fit into the limit; a long one is cut after a sentence. */
const limitText = (paragraphs: string[]) => {
	const kept: string[] = [];
	let length = 0;

	for (const paragraph of paragraphs) {
		if (length + paragraph.length <= MAX_CHARS) {
			kept.push(paragraph);
			length += paragraph.length;
			continue;
		}

		if (kept.length === 0) {
			const cut = paragraph.slice(0, MAX_CHARS);
			const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));

			kept.push(end > 0 ? cut.slice(0, end + 1) : cut);
		}

		break;
	}

	return kept;
};

/** Puts text into the clipboard; the older way where the API is not allowed. */
const copy = async (text: string, root: Node) => {
	try {
		await navigator.clipboard.writeText(text);
	} catch {
		const area = Object.assign(document.createElement("textarea"), { value: text });

		(root as ShadowRoot).append(area);
		area.select();
		document.execCommand("copy");
		area.remove();
	}
};

/** The original with every word a button that opens the card of the word. */
const OriginalWords = ({ paragraph, onPick }: { paragraph: string; onPick: (paragraph: string, index: number) => void }) => {
	const parts: ReactNode[] = [];
	let cursor = 0;

	tokenize(paragraph).forEach((token, index) => {
		parts.push(
			paragraph.slice(cursor, token.start),
			<button
				key={index}
				className="token"
				type="button"
				title={t("text.openWord")}
				onClick={() => onPick(paragraph, index)}>
				{token.text}
			</button>,
		);
		cursor = token.end;
	});

	parts.push(paragraph.slice(cursor));

	return <>{parts}</>;
};

/** The text mode: a paragraph or a selected text translated whole. */
const TextCard = ({ text, language, ai, onBack, onPickWord, onLanguageChange, onClose }: TextCardProps) => {
	const allParagraphs = text.split("\n\n");
	const paragraphs = limitText(allParagraphs);
	const truncated = paragraphs.join("").length < allParagraphs.join("").length;

	const [current, setCurrent] = useState(language);
	const [translated, setTranslated] = useState<string[]>([]);
	const [view, setView] = useState<View>("translation");
	const [loading, setLoading] = useState(true);
	const [source, setSource] = useState<Source | null>(null);
	const [warnings, setWarnings] = useState<string[]>([]);
	const [notes, setNotes] = useState<string[]>([]);
	const [statusOpen, setStatusOpen] = useState(false);
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		let cancelled = false;

		setLoading(true);

		// Paragraph by paragraph, so that they stay apart and can stand side by side.
		translate(paragraphs, current, ai !== null)
			.then(
				(result) => {
					if (cancelled) return;

					setTranslated(result.texts);
					setSource(sourceOf(result.by, ai));
					setWarnings([]);
					setNotes(result.by === "online" ? [onlineNote()] : []);
				},
				(error) => {
					if (cancelled) return;

					setTranslated([]);
					setWarnings([messageOf(error)]);
				},
			)
			.finally(() => {
				if (!cancelled) setLoading(false);
			});

		return () => {
			cancelled = true;
		};
	}, [text, current]);

	const failed = !loading && translated.length === 0;
	const problems = [...warnings, ...(failed ? [t("text.failed")] : [])];
	const words = paragraphs.join(" ").split(/\s+/).filter(Boolean).length;

	return (
		<div className={loading ? "text-card loading" : "text-card"} aria-busy={loading}>
			<header className="head">
				{onBack ? (
					<button className="back-button inline" type="button" onClick={onBack}>
						<ArrowLeft size={14} aria-hidden="true" />{t("text.toWord")}
					</button>
				) : (
					<span className="mode-label">
						<Languages size={15} aria-hidden="true" />
						{t("card.textTranslation")}
					</span>
				)}
				<span className="spacer" />
				<StatusIndicator
					loading={loading}
					source={source}
					problems={problems}
					notes={notes}
					texts={{ source: t("text.translated"), fine: t("text.ready") }}
					open={statusOpen}
					onOpenChange={setStatusOpen}
				/>
				<button className="icon-button" type="button" aria-label={t("card.close")} onClick={onClose}>
					<X size={18} aria-hidden="true" />
				</button>
			</header>

			<div className="language-bar">
				<span className="language-from">English</span>
				<ArrowRight size={14} aria-hidden="true" />
				<select
					className="language"
					name="language"
					aria-label={t("text.language")}
					value={current}
					disabled={loading}
					onChange={(event) => {
						const next = event.target.value as Language;

						// The change is a user action, which a new translation model needs.
						prepareTranslator(next);
						onLanguageChange(next);
						setCurrent(next);
					}}>
					{(Object.keys(LANGUAGES) as Language[]).map((code) => (
						<option key={code} value={code}>
							{LANGUAGES[code]}
						</option>
					))}
				</select>

				<span className="spacer" />
				<span className="text-size">
					{t("text.paragraphs", { count: paragraphs.length })} · {t("text.words", { count: words })}
				</span>
			</div>

			{truncated && (
				<p className="text-limit">
					{t("text.limit", { count: MAX_CHARS })}
				</p>
			)}

			<div className="view-switch" role="group" aria-label={t("text.view")}>
				{VIEWS.map((item) => (
					<button
						key={item.view}
						type="button"
						aria-pressed={view === item.view}
						onClick={() => setView(item.view)}>
						{t(item.label)}
					</button>
				))}
			</div>

			{loading ? (
				<div className="skeletons">
					<span className="skeleton" style={{ width: "100%" }} />
					<span className="skeleton" style={{ width: "94%" }} />
					<span className="skeleton" style={{ width: "72%" }} />
				</div>
			) : failed ? (
				<p className="text-failed">{t("text.failedHint")}</p>
			) : (
				<div key={`${current}-${view}`} className="text-body" data-field="textTranslation">
					{paragraphs.map((paragraph, index) => (
						<div key={index} className={`text-pair ${view} reveal`} style={{ "--i": index } as CSSProperties}>
							{view === "bilingual" && (
								<>
									<span className="text-label">{t("text.original")}</span>
									<p className="text-original">
										<OriginalWords paragraph={paragraph} onPick={onPickWord} />
									</p>
									<span className="text-label">{t("text.translation")}</span>
								</>
							)}
							<p className="text-translated">{translated[index]}</p>
						</div>
					))}
				</div>
			)}

			<footer className="footer end">
				<button className="button" type="button" onClick={onClose}>
					{t("card.close")}
				</button>
				<button
					className={copied ? "button primary added" : "button primary"}
					type="button"
					disabled={loading || failed}
					onClick={async (event) => {
						await copy(translated.join("\n\n"), event.currentTarget.getRootNode());
						setCopied(true);
						setTimeout(() => setCopied(false), 2000);
					}}>
					{copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
					{copied ? t("text.copied") : t("text.copy")}
				</button>
			</footer>
		</div>
	);
};

export default TextCard;
