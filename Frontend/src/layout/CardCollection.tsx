import WordCard, {
	type Word,
	type WordStatus,
} from "../components/WordCard/WordCard";

import WordListItem, { type WordActions } from "../components/WordListItem/WordListItem";

import styles from "./CardCollection.module.css";

export type ViewMode = "grid" | "list";

interface CardCollectionProps {
	words: Word[];
	getStatus: (id: string) => WordStatus;
	favorites: Set<string>;
	viewMode: ViewMode;
	onOpenCard: (id: string) => void;
	onToggleFavorite: (id: string) => void;
	getActions?: (word: Word) => WordActions;
}

const CardCollection = ({
	words,
	getStatus,
	favorites,
	viewMode,
	onOpenCard,
	onToggleFavorite,
	getActions,
}: CardCollectionProps) => {
	const list = viewMode === "list";

	return (
		<section className={list ? styles.list : styles.grid}>
			{words.map((word, index) => {
				const props = {
					word,
					delay: Math.min(index, 12) * 30,
					status: getStatus(word.id),
					isFavorite: favorites.has(word.id),
					onOpen: onOpenCard,
					onToggleFavorite,
				};

				return list ?
						<WordListItem key={word.id} {...props} actions={getActions?.(word)} />
					:	<WordCard key={word.id} {...props} />;
			})}
		</section>
	);
};

export default CardCollection;
