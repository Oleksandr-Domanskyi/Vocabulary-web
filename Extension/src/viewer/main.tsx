import { createRoot } from "react-dom/client";

import "../../../Frontend/styles/themes.css";
import "pdfjs-dist/legacy/web/pdf_viewer.css";
import "./viewer.css";

import { followSiteTheme } from "../content/theme";
import { loadLanguage, t } from "../shared/i18n";
import ChooseFile from "./ChooseFile";
import PdfPage from "./PdfPage";
import { hasAddress, leaveToChrome, readSource } from "./source";
import { connectTools } from "./tools";

const source = readSource();

if (window.top === window && (source || !hasAddress())) {
	followSiteTheme(document.documentElement);

	void loadLanguage().then((language) => {
		document.documentElement.lang = language;
		document.title = source?.name ?? t("viewer.chooseTitle");
		createRoot(document.getElementById("root")!).render(
			source ? <PdfPage source={source} onFail={() => leaveToChrome(source)} /> : <ChooseFile />,
		);
		connectTools();
	});
}
