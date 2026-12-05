import styles from "./Header.module.css";

import wordflowLogo from "../assets/images/Logo.png";
import Account, { type AccountProps } from "../components/Account/Account";

const Header = (props: AccountProps) => {
	return (
		<header className={styles.header}>
			<img className={styles.logo} src={wordflowLogo} alt="Wordflow" />

			<Account {...props} />
		</header>
	);
};

export default Header;
