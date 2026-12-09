import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { BookOpen, ImagePlus, Send, X } from "lucide-react";

import { ApiError } from "../../api/client";
import { uploadAttachment, type MessageContent } from "../../api/support";
import { CardChip, type CardWord } from "./parts";

import formStyles from "../../../styles/Form.module.css";
import styles from "./Support.module.css";
import { t } from "../../i18n";

const MAX_TEXT = 2000;
const MAX_IMAGE = 2 * 1024 * 1024;
const IMAGE_TYPES = ["image/webp", "image/jpeg", "image/png"];
const SHOWN_WORDS = 8;

// showModal() focuses the element with the autofocus attribute; React's autoFocus runs
// before the dialog opens and writes no attribute.
const focusOnOpen = (element: HTMLElement | null) => element?.setAttribute("autofocus", "");

interface Picture {
	id: string | null;
	preview: string;
}

interface ComposerProps {
	/** The words of the user, to attach one; none: no card button. */
	words?: CardWord[];
	/** Above the text: the choice of a bug or an idea for a new report. */
	children?: ReactNode;
	submitLabel: string;
	/** A chat sends with Enter; a new report with its button. */
	sendOnEnter?: boolean;
	focusOnStart?: boolean;
	onSend: (content: MessageContent) => Promise<void>;
}

/** A message: text, a card and a picture; one of them at least. */
const Composer = ({ words, children, submitLabel, sendOnEnter = false, focusOnStart = false, onSend }: ComposerProps) => {
	const [text, setText] = useState("");
	const [card, setCard] = useState<CardWord | null>(null);
	const [picture, setPicture] = useState<Picture | null>(null);
	const [picking, setPicking] = useState(false);
	const [query, setQuery] = useState("");
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const fileRef = useRef<HTMLInputElement>(null);

	// The local link of the preview lives while that picture is shown.
	const preview = picture?.preview;

	useEffect(() => () => {
		if (preview) URL.revokeObjectURL(preview);
	}, [preview]);

	const found = useMemo(() => {
		const needle = query.trim().toLocaleLowerCase();

		return (words ?? [])
			.filter(({ word, translation }) => !needle || `${word} ${translation}`.toLocaleLowerCase().includes(needle))
			.slice(0, SHOWN_WORDS);
	}, [words, query]);

	const choosePicture = async (file: File | undefined) => {
		if (!file) return;

		setError(null);

		if (!IMAGE_TYPES.includes(file.type)) return setError(t("support.imageType"));
		if (file.size > MAX_IMAGE) return setError(t("support.imageTooLarge"));

		const preview = URL.createObjectURL(file);

		setPicture({ id: null, preview });

		try {
			const { id } = await uploadAttachment(file);

			setPicture((current) => (current?.preview === preview ? { id, preview } : current));
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			// The server reads the bytes: a file named .jpg may be no picture at all.
			setPicture(null);
			setError(
				error.status === 413 ? t("support.imageTooLarge")
				: error.status === 400 ? t("support.imageType")
				: error.message,
			);
		}
	};

	const uploading = picture !== null && picture.id === null;
	const empty = text.trim().length === 0 && !card && !picture;

	const submit = async (event?: FormEvent) => {
		event?.preventDefault();

		if (empty || uploading || pending) return;

		setError(null);
		setPending(true);

		try {
			await onSend({
				text: text.trim() || undefined,
				wordId: card?.id,
				word: card?.word,
				attachmentId: picture?.id ?? undefined,
			});

			setText("");
			setCard(null);
			setPicture(null);
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			setError(error.message);
		} finally {
			setPending(false);
		}
	};

	const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
		if (sendOnEnter && event.key === "Enter" && !event.shiftKey) {
			event.preventDefault();
			submit();
		}
	};

	return (
		<form className={styles.composer} data-layout={sendOnEnter ? "chat" : "form"} onSubmit={submit}>
			{children}

			{(card || picture) && (
				<div className={styles.attached}>
					{card && (
						<span className={styles.attachedItem}>
							<CardChip word={card.word} />
							<button type="button" className={styles.removeAttached} onClick={() => setCard(null)} aria-label={t("support.remove")}>
								<X size={15} />
							</button>
						</span>
					)}

					{picture && (
						<span className={styles.attachedItem} aria-busy={uploading}>
							<img className={styles.thumb} src={picture.preview} alt={t("support.picture")} style={{ opacity: uploading ? 0.5 : 1 }} />
							<button type="button" className={styles.removeAttached} onClick={() => setPicture(null)} aria-label={t("support.remove")}>
								<X size={15} />
							</button>
						</span>
					)}
				</div>
			)}

			{picking && (
				<div className={styles.picker}>
					<input
						className={formStyles.input}
						type="search"
						value={query}
						onChange={(event) => setQuery(event.target.value)}
						placeholder={t("support.findWord")}
						aria-label={t("support.findWord")}
						autoFocus
					/>

					{found.length > 0 ?
						<ul className={styles.pickerList}>
							{found.map((word) => (
								<li key={word.id}>
									<button
										type="button"
										className={styles.pickerItem}
										onClick={() => {
											setCard(word);
											setPicking(false);
											setQuery("");
										}}>
										{word.word}
										<span>{word.translation}</span>
									</button>
								</li>
							))}
						</ul>
					:	<p className={styles.hint}>{t("support.noWords")}</p>}
				</div>
			)}

			<div className={styles.row}>
				<textarea
					className={`${formStyles.input} ${styles.text}`}
					value={text}
					onChange={(event) => setText(event.target.value)}
					onKeyDown={handleKeyDown}
					placeholder={t("support.write")}
					aria-label={t("support.write")}
					maxLength={MAX_TEXT}
					rows={sendOnEnter ? 1 : 4}
					ref={focusOnStart ? focusOnOpen : undefined}
				/>

				<label className={styles.tool} title={t("support.attachImage")}>
					<ImagePlus size={19} aria-hidden="true" />
					<input
						ref={fileRef}
						className={styles.fileInput}
						type="file"
						accept={IMAGE_TYPES.join(",")}
						aria-label={t("support.attachImage")}
						onChange={(event) => {
							choosePicture(event.target.files?.[0]);
							event.target.value = "";
						}}
					/>
				</label>

				{words && (
					<button
						type="button"
						className={styles.tool}
						onClick={() => setPicking((open) => !open)}
						aria-expanded={picking}
						title={t("support.attachCard")}
						aria-label={t("support.attachCard")}>
						<BookOpen size={19} />
					</button>
				)}

				<button
					type="submit"
					className={`${formStyles.primaryButton} ${styles.send}`}
					disabled={empty || uploading || pending}
					title={submitLabel}
					aria-label={submitLabel}>
					{sendOnEnter ? <Send size={18} /> : submitLabel}
				</button>
			</div>

			{error && (
				<p className={formStyles.error} role="alert">
					{error}
				</p>
			)}
		</form>
	);
};

export default Composer;
