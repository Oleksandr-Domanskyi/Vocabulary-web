import type { ReactNode } from "react";

import Logo from "../components/Logo/Logo";
import styles from "./CenteredCard.module.css";

const CenteredCard = ({ children }: { children: ReactNode }) => {
	return (
		<main className={styles.page}>
			<section className={styles.card}>
				<Logo className={styles.logo} />

				{children}
			</section>
		</main>
	);
};

export default CenteredCard;
