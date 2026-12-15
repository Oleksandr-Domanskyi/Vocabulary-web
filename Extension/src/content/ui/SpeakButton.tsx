import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";

import { t } from "../../shared/i18n";

const canSpeak = () => "speechSynthesis" in window;

const SpeakButton = ({ text }: { text: string }) => {
	const [speaking, setSpeaking] = useState(false);

	useEffect(() => () => window.speechSynthesis?.cancel(), [text]);

	if (!text.trim() || !canSpeak()) return null;

	const speak = () => {
		window.speechSynthesis.cancel();

		const utterance = new SpeechSynthesisUtterance(text);

		utterance.lang = "en-US";
		utterance.rate = 0.85;
		utterance.onstart = () => setSpeaking(true);
		utterance.onend = () => setSpeaking(false);
		utterance.onerror = () => setSpeaking(false);

		window.speechSynthesis.speak(utterance);
	};

	return (
		<button
			className={speaking ? "speak-button speaking" : "speak-button"}
			type="button"
			aria-label={t("word.speak")}
			title={t("word.speak")}
			onClick={speak}>
			<Volume2 size={16} aria-hidden="true" />
		</button>
	);
};

export default SpeakButton;
