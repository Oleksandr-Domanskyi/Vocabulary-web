import { useEffect, useState } from "react";

/** Reads the word aloud with the voice of the browser; stops when the word changes. */
export const useSpeech = (text: string) => {
	const [speaking, setSpeaking] = useState(false);

	useEffect(() => {
		setSpeaking(false);

		return () => window.speechSynthesis?.cancel();
	}, [text]);

	const speak = () => {
		if (!("speechSynthesis" in window)) return;

		window.speechSynthesis.cancel();

		const utterance = new SpeechSynthesisUtterance(text);

		utterance.lang = "en-US";
		utterance.rate = 0.85;
		utterance.onstart = () => setSpeaking(true);
		utterance.onend = () => setSpeaking(false);
		utterance.onerror = () => setSpeaking(false);

		window.speechSynthesis.speak(utterance);
	};

	return { speaking, speak };
};
