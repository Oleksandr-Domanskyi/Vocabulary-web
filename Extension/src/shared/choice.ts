export type Choice = "word" | "paragraph" | "text";

declare global {
	var vocabularyChoice: Choice | undefined;
	var vocabularyText: string | undefined;
}
