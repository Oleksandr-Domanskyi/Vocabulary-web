import styles from "./Logo.module.css";

const WAVE = "M6.5 12C8 18.5 9.6 21.5 11.3 21.5C13.4 21.5 14 15 16 15C18 15 18.6 21.5 20.7 21.5C22.4 21.5 24 18.5 25.5 12";

export const LogoMark = ({ size = 30 }: { size?: number }) => (
	<svg className={styles.mark} width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
		<rect className={styles.tile} width="32" height="32" rx="8" />
		<path className={styles.wave} d={WAVE} />
	</svg>
);

interface LogoProps {
	className?: string;
	collapsible?: boolean;
}

const Logo = ({ className, collapsible = false }: LogoProps) => (
	<span
		className={[styles.logo, collapsible ? styles.collapsible : "", className ?? ""].filter(Boolean).join(" ")}
		role="img"
		aria-label="Wordflow">
		<LogoMark />
		<span className={styles.name} aria-hidden="true">
			wordflow
		</span>
	</span>
);

export default Logo;
