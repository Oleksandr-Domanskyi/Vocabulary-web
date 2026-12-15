import { useEffect, useState } from "react";

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

export const useSpeech = (text: string) => {
	const [speaking, setSpeaking] = useState(false);

	useEffect(() => {
		setSpeaking(false);

		return () => window.speechSynthesis?.cancel();
	}, [text]);

	const say = (rate: number) => {
		if (!canSpeak()) return;

		window.speechSynthesis.cancel();

		const utterance = new SpeechSynthesisUtterance(text);

		utterance.lang = "en-US";
		utterance.rate = rate;
		utterance.onstart = () => setSpeaking(true);
		utterance.onend = () => setSpeaking(false);
		utterance.onerror = () => setSpeaking(false);

		window.speechSynthesis.speak(utterance);
	};

	return { speaking, speak: () => say(0.85), speakSlowly: () => say(0.5) };
};
