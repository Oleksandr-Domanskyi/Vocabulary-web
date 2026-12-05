import type { ReactNode } from "react";

import logo from "../assets/images/Logo.png";
import styles from "./CenteredCard.module.css";

const CenteredCard = ({ children }: { children: ReactNode }) => {
	return (
		<main className={styles.page}>
			<section className={styles.card}>
				<img className={styles.logo} src={logo} alt="Wordflow" />

				{children}
			</section>
		</main>
	);
};

export default CenteredCard;
