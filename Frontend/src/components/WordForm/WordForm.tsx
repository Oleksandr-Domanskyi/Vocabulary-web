import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";

import { ApiError } from "../../api/client";
import {
	createWord,
	getWordDraft,
	LANGUAGES,
	LEVELS,
	updateWord,
	WORD_TYPES,
	type DictionaryDraft,
	type ExampleDraft,
	type TranslationDraft,
	type WordDraft,
} from "../../api/vocabulary";
import Dialog from "../Dialog/Dialog";
import dialogStyles from "../Dialog/Dialog.module.css";
import type { Word } from "../WordCard/WordCard";
import { preferredLanguages } from "../../utils/preferences";

import formStyles from "../../../styles/Form.module.css";
import styles from "./WordForm.module.css";
import { t } from "../../i18n";

interface WordFormProps {
	/** ID of the word to edit. A new word is created without it. */
	wordId: string | null;
	userId: string;
	canCreateCommon: boolean;
	onSaved: (word: Word) => void;
	onClose: () => void;
}

const NEW_WORD: WordDraft = {
	word: "",
	wordType: "Nouns",
	level: "A1",
	definition: "",
	detailedDefinition: "",
	transcription: "",
	imageUrl: "",
	examples: [{ sentence: "" }],
	dictionaries: [],
	translations: [
		{
			language: preferredLanguages()[0],
			word: "",
			definition: "",
			detailedDefinition: "",
			examples: [{ sentence: "" }],
		},
	],
};

const replaceAt = <T,>(items: T[], index: number, changes: Partial<T>) =>
	items.map((item, i) => (i === index ? { ...item, ...changes } : item));

const removeAt = <T,>(items: T[], index: number) =>
	items.filter((_, i) => i !== index);

const WordForm = ({
	wordId,
	userId,
	canCreateCommon,
	onSaved,
	onClose,
}: WordFormProps) => {
	const [draft, setDraft] = useState<WordDraft | null>(
		wordId ? null : NEW_WORD,
	);
	// The word as loaded: its picture is drawn again when the word changes.
	const [savedWord, setSavedWord] = useState<string | null>(null);
	const [isCommon, setIsCommon] = useState(false);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (!wordId) return;

		getWordDraft(wordId).then((loaded) => {
			setDraft(loaded);
			setSavedWord(loaded.word);
		}, (reason) => {
			if (!(reason instanceof ApiError)) throw reason;

			setError(reason.message);
		});
	}, [wordId]);

	const handleSubmit = async (event: FormEvent) => {
		event.preventDefault();

		if (!draft) return;

		setError(null);
		setSaving(true);

		try {
			// The picture is drawn by the app after saving, not chosen by the user.
			const keepsPicture = draft.word.trim() === savedWord?.trim();
			const toSave = { ...draft, imageUrl: keepsPicture ? draft.imageUrl : "" };

			onSaved(
				wordId ?
					await updateWord(wordId, toSave, setDraft)
				:	await createWord(toSave, isCommon ? null : userId),
			);

			onClose();
		} catch (error) {
			if (!(error instanceof ApiError)) throw error;

			setError(error.message);
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog title={wordId ? t("form.editTitle") : t("form.newTitle")} onClose={onClose}>
			<form className={styles.form} onSubmit={handleSubmit}>
				{draft && (
					<DraftFields
						draft={draft}
						isNew={!wordId}
						onChange={(changes) => setDraft({ ...draft, ...changes })}
					/>
				)}

				{!draft && !error && (
					<p className={formStyles.hint} role="status">
						{t("common.loading")}
					</p>
				)}

				{!wordId && canCreateCommon && (
					<label className={styles.checkbox}>
						<input
							type="checkbox"
							checked={isCommon}
							onChange={(event) => setIsCommon(event.target.checked)}
						/>
						{t("form.common")}
					</label>
				)}

				{error && (
					<p className={formStyles.error} role="alert">
						{error}
					</p>
				)}

				<div className={dialogStyles.actions}>
					<button
						type="button"
						className={formStyles.secondaryButton}
						onClick={onClose}>
						{t("common.cancel")}
					</button>

					<button
						type="submit"
						className={formStyles.primaryButton}
						disabled={!draft || saving}>
						{t("common.save")}
					</button>
				</div>
			</form>
		</Dialog>
	);
};

interface DraftFieldsProps {
	draft: WordDraft;
	isNew: boolean;
	onChange: (changes: Partial<WordDraft>) => void;
}

const DraftFields = ({ draft, isNew, onChange }: DraftFieldsProps) => {
	const { examples, translations, dictionaries } = draft;

	const freeLanguages = preferredLanguages().filter(
		(language) => !translations.some((item) => item.language === language),
	);

	// Every translation contains a translation of every example.
	const setExamples = (
		change: (items: ExampleDraft[]) => ExampleDraft[],
	) =>
		onChange({
			examples: change(examples),
			translations: translations.map((translation) => ({
				...translation,
				examples: change(translation.examples),
			})),
		});

	const changeTranslation = (
		index: number,
		changes: Partial<TranslationDraft>,
	) => onChange({ translations: replaceAt(translations, index, changes) });

	const changeDictionary = (index: number, changes: Partial<DictionaryDraft>) =>
		onChange({ dictionaries: replaceAt(dictionaries, index, changes) });

	return (
		<>
			<div className={styles.row}>
				<Field
					label={t("form.word")}
					value={draft.word}
					onChange={(word) => onChange({ word })}
					maxLength={100}
				/>

				<Field
					label={t("form.transcription")}
					value={draft.transcription}
					onChange={(transcription) => onChange({ transcription })}
					maxLength={150}
				/>
			</div>

			<div className={styles.row}>
				<Select
					label={t("form.partOfSpeech")}
					value={draft.wordType}
					options={WORD_TYPES}
					onChange={(wordType) => onChange({ wordType })}
				/>

				<Select
					label={t("form.level")}
					value={draft.level}
					options={toOptions(LEVELS)}
					onChange={(level) => onChange({ level })}
				/>
			</div>

			<Field
				label={t("form.definition")}
				value={draft.definition}
				onChange={(definition) => onChange({ definition })}
				maxLength={2000}
				multiline
			/>

			{/* The backend ignores the removal of saved items. */}
			{!isNew && (
				<p className={formStyles.hint}>
					{t("form.savedHint")}
				</p>
			)}

			<Section
				title={t("form.examples")}
				addLabel={t("form.addExample")}
				onAdd={() => setExamples((items) => [...items, { sentence: "" }])}>
				{examples.map((example, index) => (
					<div key={index} className={styles.row}>
						<Field
							label={t("form.example", { number: index + 1 })}
							value={example.sentence}
							onChange={(sentence) =>
								onChange({ examples: replaceAt(examples, index, { sentence }) })
							}
							maxLength={1000}
						/>

						{!example.id && (
							<RemoveButton
								label={t("form.removeExample", { number: index + 1 })}
								onClick={() => setExamples((items) => removeAt(items, index))}
							/>
						)}
					</div>
				))}
			</Section>

			<Section
				title={t("form.translations")}
				addLabel={t("form.addTranslation")}
				onAdd={
					freeLanguages.length > 0 ?
						() =>
							onChange({
								translations: [
									...translations,
									{
										language: freeLanguages[0],
										word: "",
										definition: "",
										detailedDefinition: "",
										examples: examples.map(() => ({ sentence: "" })),
									},
								],
							})
					:	undefined
				}>
				{translations.map((translation, index) => {
					const { language } = translation;

					return (
						<fieldset key={index} className={styles.translation}>
							<legend className={styles.legend}>{t("form.translationLegend", { language })}</legend>

							<div className={styles.row}>
								<Select
									label={t("form.language")}
									value={language}
									options={toOptions(
										translation.id ? [language] : [language, ...freeLanguages],
									)}
									onChange={(value) =>
										changeTranslation(index, { language: value })
									}
									disabled={Boolean(translation.id)}
								/>

								<Field
									label={t("form.translatedWord")}
									value={translation.word}
									onChange={(word) => changeTranslation(index, { word })}
									maxLength={500}
								/>

								{!translation.id && (
									<RemoveButton
										label={t("form.removeTranslation", { language })}
										onClick={() =>
											onChange({ translations: removeAt(translations, index) })
										}
									/>
								)}
							</div>

							<Field
								label={t("form.translatedDefinition")}
								value={translation.definition}
								onChange={(definition) =>
									changeTranslation(index, { definition })
								}
								maxLength={2000}
								multiline
							/>

							{translation.examples.map((example, exampleIndex) => (
								<Field
									key={exampleIndex}
									label={t("form.translatedExample", { number: exampleIndex + 1 })}
									value={example.sentence}
									onChange={(sentence) =>
										changeTranslation(index, {
											examples: replaceAt(translation.examples, exampleIndex, {
												sentence,
											}),
										})
									}
									maxLength={1000}
								/>
							))}
						</fieldset>
					);
				})}
			</Section>

			<Section
				title={t("form.dictionaries")}
				addLabel={t("form.addDictionary")}
				onAdd={() =>
					onChange({
						dictionaries: [
							...dictionaries,
							{ name: "", url: "", language: LANGUAGES[0] },
						],
					})
				}>
				{dictionaries.map((dictionary, index) => (
					<div key={index} className={styles.row}>
						<Field
							label={t("form.dictionaryName")}
							value={dictionary.name}
							onChange={(name) => changeDictionary(index, { name })}
							maxLength={150}
						/>

						<Field
							label={t("form.dictionaryUrl")}
							type="url"
							value={dictionary.url}
							onChange={(url) => changeDictionary(index, { url })}
							maxLength={2048}
						/>

						<Select
							label={t("form.language")}
							value={dictionary.language}
							options={toOptions(LANGUAGES)}
							onChange={(language) => changeDictionary(index, { language })}
						/>

						{!dictionary.id && (
							<RemoveButton
								label={t("form.removeDictionary", { number: index + 1 })}
								onClick={() =>
									onChange({ dictionaries: removeAt(dictionaries, index) })
								}
							/>
						)}
					</div>
				))}
			</Section>
		</>
	);
};

interface FieldProps {
	label: string;
	value: string;
	onChange: (value: string) => void;
	maxLength: number;
	type?: "text" | "url";
	multiline?: boolean;
	optional?: boolean;
}

const Field = ({
	label,
	value,
	onChange,
	maxLength,
	type = "text",
	multiline = false,
	optional = false,
}: FieldProps) => {
	const props = {
		className: formStyles.input,
		value,
		maxLength,
		required: !optional,
	};

	return (
		<label className={formStyles.field}>
			{label}
			{multiline ?
				<textarea {...props} onChange={(event) => onChange(event.target.value)} />
			:	<input
					{...props}
					type={type}
					onChange={(event) => onChange(event.target.value)}
				/>
			}
		</label>
	);
};

const toOptions = (values: string[]) =>
	values.map((value) => ({ value, label: value }));

interface SelectProps {
	label: string;
	value: string;
	options: { value: string; label: string }[];
	onChange: (value: string) => void;
	disabled?: boolean;
}

const Select = ({ label, value, options, onChange, disabled }: SelectProps) => (
	<label className={`${formStyles.field} ${styles.select}`}>
		{label}
		<select
			className={formStyles.input}
			value={value}
			onChange={(event) => onChange(event.target.value)}
			disabled={disabled}>
			{options.map((option) => (
				<option key={option.value} value={option.value}>
					{option.label}
				</option>
			))}
		</select>
	</label>
);

interface SectionProps {
	title: string;
	addLabel: string;
	onAdd?: () => void;
	children: ReactNode;
}

const Section = ({ title, addLabel, onAdd, children }: SectionProps) => (
	<section className={styles.section}>
		<h3 className={styles.sectionTitle}>{title}</h3>

		{children}

		{onAdd && (
			<button type="button" className={styles.addButton} onClick={onAdd}>
				<Plus size={15} />
				{addLabel}
			</button>
		)}
	</section>
);

const RemoveButton = ({
	label,
	onClick,
}: {
	label: string;
	onClick: () => void;
}) => (
	<button
		type="button"
		className={styles.removeButton}
		onClick={onClick}
		title={label}
		aria-label={label}>
		<Trash2 size={16} />
	</button>
);

export default WordForm;
