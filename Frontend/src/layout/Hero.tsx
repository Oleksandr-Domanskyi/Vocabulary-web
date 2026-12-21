import type { ReactNode } from "react";

import type { SidebarPage } from "./SideBar";

import styles from "./Hero.module.css";
import { t, type MessageKey } from "../i18n";

interface HeroProps {
	page: SidebarPage;
	children: ReactNode;
}

const TITLES: Record<SidebarPage, MessageKey> = {
	today: "pages.today",
	all: "pages.all",
	learning: "pages.learning",
	known: "pages.known",
	favorites: "pages.favorites",
	archive: "pages.archive",
	hidden: "pages.hidden",
	review: "practice.review",
	quiz: "practice.quiz",
	spelling: "practice.spelling",
	listening: "practice.listening",
	admin: "pages.admin",
};

const Hero = ({ page, children }: HeroProps) => (
	<header className={styles.hero}>
		<h1 className={styles.title}>{t(TITLES[page])}</h1>

		{children}
	</header>
);

export default Hero;
