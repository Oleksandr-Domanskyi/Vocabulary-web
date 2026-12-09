import { createRoot } from "react-dom/client";

import { loadLanguage, t } from "../shared/i18n";
import OptionsPage from "./OptionsPage";
import "./options.css";

// The texts in the language chosen on the site are loaded first.
void loadLanguage().then((language) => {
	document.documentElement.lang = language;
	document.title = t("options.title");
	createRoot(document.getElementById("root")!).render(<OptionsPage />);
});
