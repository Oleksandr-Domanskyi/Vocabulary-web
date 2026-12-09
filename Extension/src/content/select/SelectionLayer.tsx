import { useState, type PointerEvent } from "react";

import type { Language } from "../../shared/vocabulary";
import type { Area } from "./passage";
import { prepareTranslator } from "../translator";
import { t } from "../../shared/i18n";

interface SelectionLayerProps {
	language: Language | null;
	onSelect: (area: Area) => void;
}

interface Point {
	x: number;
	y: number;
}

const toArea = (origin: Point, event: PointerEvent): Area => ({
	left: Math.min(origin.x, event.clientX),
	top: Math.min(origin.y, event.clientY),
	right: Math.max(origin.x, event.clientX),
	bottom: Math.max(origin.y, event.clientY),
});

/** Darkens the page; a drag selects an area, a click selects the word under it. */
const SelectionLayer = ({ language, onSelect }: SelectionLayerProps) => {
	const [origin, setOrigin] = useState<Point | null>(null);
	const [area, setArea] = useState<Area | null>(null);

	return (
		<div
			className={area ? "layer selecting dragging" : "layer selecting"}
			onPointerDown={(event) => {
				if (event.button !== 0) return;

				event.preventDefault();
				event.currentTarget.setPointerCapture(event.pointerId);
				setOrigin({ x: event.clientX, y: event.clientY });
			}}
			onPointerMove={(event) => {
				if (origin) setArea(toArea(origin, event));
			}}
			onPointerUp={(event) => {
				if (!origin) return;

				// The release is a user action, which Chrome needs to download a
				// translation model, so the translator is created right now.
				if (language) prepareTranslator(language);

				onSelect(toArea(origin, event));
			}}>
			{area && (
				<div
					className="frame"
					style={{
						left: area.left,
						top: area.top,
						width: area.right - area.left,
						height: area.bottom - area.top,
					}}
				/>
			)}

			{/* A word or a text: the size of the selection tells which. */}
			<div className="hint">
				{/* The parts in bold are marked in the text of the dictionary. */}
				<span dangerouslySetInnerHTML={{ __html: t("select.hint") }} />
			</div>
		</div>
	);
};

export default SelectionLayer;
