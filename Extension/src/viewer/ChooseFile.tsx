import { useState, type DragEvent } from "react";

import { t } from "../shared/i18n";
import PdfPage from "./PdfPage";
import { sourceOfFile, type PdfSource } from "./source";

const ChooseFile = () => {
	const [source, setSource] = useState<PdfSource | null>(null);
	const [failed, setFailed] = useState<string | null>(null);

	const open = (file: File | undefined) => {
		if (!file) return;

		document.title = file.name;
		setSource(sourceOfFile(file));
	};

	const handleDrop = (event: DragEvent) => {
		event.preventDefault();
		open(event.dataTransfer.files[0]);
	};

	const handleFail = () => {
		if (source) URL.revokeObjectURL(source.url);
		setFailed(source?.name ?? null);
		setSource(null);
	};

	if (source) return <PdfPage source={source} onFail={handleFail} />;

	return (
		<main className="choose" onDragOver={(event) => event.preventDefault()} onDrop={handleDrop}>
			<h1>{t("viewer.chooseTitle")}</h1>
			<p>{t("viewer.chooseHint")}</p>
			<label>
				{t("viewer.choose")}
				<input type="file" accept="application/pdf,.pdf" onChange={(event) => open(event.target.files?.[0])} />
			</label>
			{failed && (
				<p className="failed" role="alert">
					{t("viewer.failed", { name: failed })}
				</p>
			)}
		</main>
	);
};

export default ChooseFile;
