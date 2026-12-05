/**
 * What the button at the selected text asked for: the word card, the
 * paragraph of the selection, or the selected text translated whole.
 */
export type Choice = "word" | "paragraph" | "text";

declare global {
	/** Set by the service worker right before content.js runs; read once. */
	var vocabularyChoice: Choice | undefined;
}
