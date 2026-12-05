import WordCard, {
	type Word,
	type WordStatus,
} from "../components/WordCard/WordCard";

import WordListItem from "../components/WordListItem/WordListItem";

import styles from "./CardCollection.module.css";

/** A deck shows one word at a time, the others show all words. */
export type ViewMode = "deck" | "grid" | "list";

interface CardCollectionProps {
	words: Word[];
	getStatus: (id: string) => WordStatus;
	favorites: Set<string>;
	viewMode: Exclude<ViewMode, "deck">;
	onOpenCard: (id: string) => void;
	onToggleFavorite: (id: string) => void;
}

const CardCollection = ({
	words,
	getStatus,
	favorites,
	viewMode,
	onOpenCard,
	onToggleFavorite,
}: CardCollectionProps) => {
	const Item = viewMode === "list" ? WordListItem : WordCard;

	return (
		<section className={viewMode === "list" ? styles.list : styles.grid}>
			{words.map((word, index) => (
				<Item
					key={word.id}
					// A short cascade, so that a long list does not wait for its end.
					delay={Math.min(index, 12) * 30}
					word={word}
					status={getStatus(word.id)}
					isFavorite={favorites.has(word.id)}
					onOpen={onOpenCard}
					onToggleFavorite={onToggleFavorite}
				/>
			))}
		</section>
	);
};

export default CardCollection;
