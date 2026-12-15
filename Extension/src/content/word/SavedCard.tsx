import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, CircleCheck, ExternalLink, Languages, X } from "lucide-react";

import { background } from "../../shared/messages";
import { examplesOf, translationIn } from "../../shared/saved";
import { LANGUAGES, WORD_TYPES, type Language, type SavedWord } from "../../shared/vocabulary";
import ExamplePager from "./ExamplePager";
import SpeakButton from "../ui/SpeakButton";
import { t } from "../../shared/i18n";

interface SavedCardProps {
	word: SavedWord;
	language: Language;
	picker: ReactNode;
	onBack: (() => void) | null;
	onTranslateText: (() => void) | null;
	onTranslateInContext: () => void;
	onClose: () => void;
	justAdded?: boolean;
}

const usePicture = (url: string | null) => {
	const [picture, setPicture] = useState<string | null | undefined>(url ? undefined : null);

	useEffect(() => {
		if (!url) return;

		let active = true;

		background
			.call("picture", { url })
			.catch(() => null)
			.then((loaded) => active && setPicture(loaded));

		return () => {
			active = false;
		};
	}, [url]);

	return picture;
};

const SavedCard = ({
	word,
	language,
	picker,
	onBack,
	onTranslateText,
	onTranslateInContext,
	onClose,
	justAdded = false,
}: SavedCardProps) => {
	const picture = usePicture(word.image);
	const [pictureFailed, setPictureFailed] = useState(false);

	const translation = translationIn(word, language);
	const examples = examplesOf(word, translation).filter((example) => example.sentence.trim());
	const showPicture = picture !== null && !pictureFailed;

	return (
		<div className="word-card saved-card">
			{onBack && (
				<button className="back-button" type="button" onClick={onBack}>
					<ArrowLeft size={14} aria-hidden="true" />
					{t("word.toText")}
				</button>
			)}

			<header className="head context-head">
				<div className="context">{picker}</div>

				<div className="head-icons">
					<button className="icon-button" type="button" aria-label={t("card.close")} onClick={onClose}>
						<X size={18} aria-hidden="true" />
					</button>
				</div>
			</header>

			<p className={justAdded ? "saved-note added" : "saved-note"}>
				<CircleCheck size={15} aria-hidden="true" />
				{justAdded ? t("saved.added") : t("saved.mark")}
			</p>

			<div className="saved-identity">
				{showPicture && (
					<span className={picture ? "saved-thumb" : "saved-thumb loading"}>
						{picture && <img src={picture} alt="" onError={() => setPictureFailed(true)} />}
					</span>
				)}

				<div className="saved-identity-text">
					<div className="heading">
						<h2 className="title" data-field="word">
							{word.word}
						</h2>
						{word.transcription && (
							<span className="phonetic" data-field="transcription">
								{word.transcription}
							</span>
						)}
						<SpeakButton text={word.word} />
					</div>

					<span className="badges">
						{word.wordType && (
							<span className="badge" data-field="wordType" title={t("word.partOfSpeech")}>
								{WORD_TYPES[word.wordType]}
							</span>
						)}
						{word.level && (
							<span className="badge" data-field="level" title={t("word.levelTitle")}>
								{word.level}
							</span>
						)}
						{translation && translation.language !== language && (
							<span className="badge" title={t("word.language")}>
								{LANGUAGES[translation.language]}
							</span>
						)}
					</span>
				</div>
			</div>

			<div className="content">
				{translation && (
					<p className="translation" data-field="translation">
						{translation.word}
					</p>
				)}

				<button className="context-link" type="button" onClick={onTranslateInContext}>
					<Languages size={14} aria-hidden="true" />
					{t("saved.inContext")}
				</button>

				{word.definition && (
					<div className="definition">
						<p data-field="definition">{word.definition}</p>
						{translation?.definition && (
							<p className="translated" data-field="translatedDefinition">
								{translation.definition}
							</p>
						)}
					</div>
				)}

				<ExamplePager examples={examples} word={word.word} />
			</div>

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
					<button className="button primary" type="button" onClick={() => void background.call("openSite", {})}>
						<ExternalLink size={15} aria-hidden="true" />
						{t("saved.open")}
					</button>
				</div>
			</footer>
		</div>
	);
};

export default SavedCard;
