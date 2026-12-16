import { createRoot } from "react-dom/client";

import "../../../Frontend/styles/themes.css";
import "./options.css";

import { followSiteTheme } from "../content/theme";
import { loadLanguage, t } from "../shared/i18n";
import OptionsPage from "./OptionsPage";

followSiteTheme(document.documentElement);

void loadLanguage().then((language) => {
	document.documentElement.lang = language;
	document.title = t("options.title");
	createRoot(document.getElementById("root")!).render(<OptionsPage />);
});
