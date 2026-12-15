import {
	ArrowLeft,
	CreditCard,
	KeyRound,
	Keyboard,
	Palette,
	Trash2,
	UserRound,
	type LucideIcon,
} from "lucide-react";

import type { ProfileUpdate, UserProfile, UserStatistics } from "../../api/users";
import type { Preferences } from "../../utils/preferences";
import AiSection from "./AiSection";
import AppearanceSection from "./AppearanceSection";
import DeleteSection from "./DeleteSection";
import ExtensionSection from "./ExtensionSection";
import ProfileSection from "./ProfileSection";
import SubscriptionSection from "./SubscriptionSection";

import styles from "./Settings.module.css";
import { t, type MessageKey } from "../../i18n";

export type SettingsSection =
	| "profile"
	| "appearance"
	| "subscription"
	| "ai"
	| "extension"
	| "delete";

export const SETTINGS_SECTIONS: Record<
	SettingsSection,
	{ label: MessageKey; icon: LucideIcon }
> = {
	profile: { label: "settings.profile", icon: UserRound },
	appearance: { label: "settings.appearance", icon: Palette },
	subscription: { label: "settings.subscription", icon: CreditCard },
	ai: { label: "settings.ai", icon: KeyRound },
	extension: { label: "settings.extension", icon: Keyboard },
	delete: { label: "settings.delete", icon: Trash2 },
};

interface SettingsPageProps {
	user: UserProfile;
	roles: string[];
	subscription: string | null;
	statistics: UserStatistics;
	preferences: Preferences;
	onPreferencesChange: (preferences: Preferences) => void;
	section: SettingsSection;
	onSectionChange: (section: SettingsSection) => void;
	onBack: () => void;
	onUpdateProfile: (data: ProfileUpdate) => Promise<void>;
	onProfileChanged: () => Promise<void>;
	onDeleteAccount: () => Promise<void>;
}

const SettingsPage = ({
	user,
	roles,
	subscription,
	statistics,
	preferences,
	onPreferencesChange,
	section,
	onSectionChange,
	onBack,
	onUpdateProfile,
	onProfileChanged,
	onDeleteAccount,
}: SettingsPageProps) => (
	<div className={styles.page}>
		<nav className={styles.navigation} aria-label={t("settings.sections")}>
			<button type="button" className={styles.backButton} onClick={onBack}>
				<ArrowLeft size={17} aria-hidden="true" />
				{t("settings.backToWords")}
			</button>

			{(Object.keys(SETTINGS_SECTIONS) as SettingsSection[]).map((key) => {
				const { label, icon: Icon } = SETTINGS_SECTIONS[key];

				return (
					<button
						key={key}
						type="button"
						className={[
							styles.navItem,
							key === section ? styles.active : "",
							key === "delete" ? styles.dangerItem : "",
						]
							.filter(Boolean)
							.join(" ")}
						aria-current={key === section ? "page" : undefined}
						onClick={() => onSectionChange(key)}>
						<Icon size={18} aria-hidden="true" />
						{t(label)}
					</button>
				);
			})}
		</nav>

		<main className={styles.content}>
			<h1 className={styles.title}>{t(SETTINGS_SECTIONS[section].label)}</h1>

			{section === "profile" && (
				<ProfileSection
					user={user}
					roles={roles}
					subscription={subscription}
					statistics={statistics}
					preferences={preferences}
					onPreferencesChange={onPreferencesChange}
					onUpdateProfile={onUpdateProfile}
					onProfileChanged={onProfileChanged}
					onOpenSubscription={() => onSectionChange("subscription")}
				/>
			)}
			{section === "appearance" && <AppearanceSection />}
			{section === "subscription" && (
				<SubscriptionSection subscription={subscription} />
			)}
			{section === "ai" && <AiSection />}
			{section === "extension" && <ExtensionSection />}
			{section === "delete" && (
				<DeleteSection onDeleteAccount={onDeleteAccount} />
			)}
		</main>
	</div>
);

export default SettingsPage;
