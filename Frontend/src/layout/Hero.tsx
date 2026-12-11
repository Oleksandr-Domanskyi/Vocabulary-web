import type { ReactNode } from "react";

import type { SidebarPage } from "./SideBar";

import styles from "./Hero.module.css";
import { t, type MessageKey } from "../i18n";

interface HeroProps {
	page: SidebarPage;
	/** What is done on the page: the view and adding a word. */
	children: ReactNode;
}

const TITLES: Record<SidebarPage, MessageKey> = {
	all: "pages.all",
	learning: "pages.learning",
	known: "pages.known",
	favorites: "pages.favorites",
	archive: "pages.archive",
	hidden: "pages.hidden",
	review: "practice.review",
};

/** The name of the page and its actions, on one line. The counts are in the sidebar, the streak in the header. */
const Hero = ({ page, children }: HeroProps) => (
	<header className={styles.hero}>
		<h1 className={styles.title}>{t(TITLES[page])}</h1>

		{children}
	</header>
);

export default Hero;
