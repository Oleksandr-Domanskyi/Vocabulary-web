// The service worker: opening the card, and answering the requests of the pages.

import { loadLanguage } from "../shared/i18n";
import "./launcher";
import "./handlers";
import "./siteBridge";

// The texts of the worker in the language chosen on the site.
void loadLanguage();
