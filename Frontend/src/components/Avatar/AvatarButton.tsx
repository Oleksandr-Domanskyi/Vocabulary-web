import { useRef, useState } from "react";
import { Camera } from "lucide-react";

import AvatarEditor from "./AvatarEditor";

import styles from "./Avatar.module.css";
import { t } from "../../i18n";

interface AvatarButtonProps {
	src: string;
	className: string;
	onChanged: () => Promise<void>;
}

const AvatarButton = ({ src, className, onChanged }: AvatarButtonProps) => {
	const [file, setFile] = useState<File | null>(null);
	const inputRef = useRef<HTMLInputElement>(null);

	return (
		<div className={styles.root} onKeyDown={(event) => event.stopPropagation()}>
			<button
				type="button"
				className={`${styles.button} ${className}`}
				title={t("avatar.change")}
				aria-label={t("avatar.change")}
				onClick={() => inputRef.current?.click()}>
				<img className={styles.image} src={src} alt="" />
				<span className={styles.overlay}>
					<Camera size={22} aria-hidden="true" />
				</span>
			</button>

			<input
				ref={inputRef}
				type="file"
				accept="image/*"
				hidden
				onChange={(event) => {
					setFile(event.target.files?.[0] ?? null);
					event.target.value = "";
				}}
			/>

			{file && <AvatarEditor file={file} onSaved={onChanged} onClose={() => setFile(null)} />}
		</div>
	);
};

export default AvatarButton;
