import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import type { Example } from "../../shared/vocabulary";
import { t } from "../../shared/i18n";

interface ExamplePagerProps {
	examples: Example[];
	word: string;
}

/** The sentence with the word in it marked. */
const Sentence = ({ text, word }: { text: string; word: string }) => {
	const at = text.toLowerCase().indexOf(word.toLowerCase());

	if (!word || at === -1) return <>{text}</>;

	return (
		<>
			{text.slice(0, at)}
			<mark>{text.slice(at, at + word.length)}</mark>
			{text.slice(at + word.length)}
		</>
	);
};

/** One example at a time, so that the card fits on the screen. */
const ExamplePager = ({ examples, word }: ExamplePagerProps) => {
	const [index, setIndex] = useState(0);
	const [direction, setDirection] = useState<"next" | "previous">("next");

	if (examples.length === 0) return null;

	const go = (next: number) => {
		setDirection(next > index ? "next" : "previous");
		setIndex(next);
	};

	const example = examples[index];

	return (
		<section className="examples" aria-label={t("examples.label")}>
			<div className="examples-head">
				<span>
					{t("examples.position", { index: index + 1, total: examples.length })}
				</span>

				<div className="pager">
					<button
						className="icon-button small"
						type="button"
						aria-label={t("examples.previous")}
						disabled={index === 0}
						onClick={() => go(index - 1)}>
						<ChevronLeft size={16} aria-hidden="true" />
					</button>

					{examples.map((_, dot) => (
						<button
							key={dot}
							className={dot === index ? "dot current" : "dot"}
							type="button"
							aria-label={t("examples.dot", { number: dot + 1 })}
							aria-current={dot === index}
							onClick={() => go(dot)}
						/>
					))}

					<button
						className="icon-button small"
						type="button"
						aria-label={t("examples.next")}
						disabled={index === examples.length - 1}
						onClick={() => go(index + 1)}>
						<ChevronRight size={16} aria-hidden="true" />
					</button>
				</div>
			</div>

			{/* Keyed, so that every example slides in from its side. */}
			<div key={index} className={`example ${direction}`} data-field="example">
				<p>
					<Sentence text={example.sentence} word={word} />
				</p>
				<p className="translated">{example.translation}</p>
			</div>
		</section>
	);
};

export default ExamplePager;
