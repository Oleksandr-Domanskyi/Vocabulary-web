import type { ProfileUpdate, UserProfile, UserStatistics } from "../../api/users";
import type { Preferences } from "../../utils/preferences";
import AccountInfoCard from "./AccountInfoCard";
import LearningGoalsCard from "./LearningGoalsCard";
import PublicProfileCard from "./PublicProfileCard";

interface ProfileSectionProps {
	user: UserProfile;
	roles: string[];
	subscription: string | null;
	statistics: UserStatistics;
	preferences: Preferences;
	onPreferencesChange: (preferences: Preferences) => void;
	onUpdateProfile: (data: ProfileUpdate) => Promise<void>;
	onProfileChanged: () => Promise<void>;
	onOpenSubscription: () => void;
}

const ProfileSection = ({
	user,
	roles,
	subscription,
	statistics,
	preferences,
	onPreferencesChange,
	onUpdateProfile,
	onProfileChanged,
	onOpenSubscription,
}: ProfileSectionProps) => (
	<>
		<PublicProfileCard
			user={user}
			statistics={statistics}
			onUpdateProfile={onUpdateProfile}
			onProfileChanged={onProfileChanged}
		/>

		<LearningGoalsCard preferences={preferences} onChange={onPreferencesChange} />

		<AccountInfoCard
			user={user}
			roles={roles}
			subscription={subscription}
			onProfileChanged={onProfileChanged}
			onOpenSubscription={onOpenSubscription}
		/>
	</>
);

export default ProfileSection;
