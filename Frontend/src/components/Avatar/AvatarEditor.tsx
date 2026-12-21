import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { ApiError } from "../../api/client";
import { uploadAvatar } from "../../api/users";
import Dialog from "../Dialog/Dialog";
import { cutAvatar, FRAME, keepInside, MAX_ZOOM, shownSize, zoomTo, type Crop, type Size } from "./crop";

import dialogStyles from "../Dialog/Dialog.module.css";
import formStyles from "../../../styles/Form.module.css";
import styles from "./Avatar.module.css";
import { t } from "../../i18n";

const START: Crop = { zoom: 1, x: 0, y: 0 };
const KEY_STEP = 10;
const WHEEL_SPEED = 0.0015;

const ARROWS: Record<string, [number, number]> = {
	ArrowLeft: [-KEY_STEP, 0],
	ArrowRight: [KEY_STEP, 0],
	ArrowUp: [0, -KEY_STEP],
	ArrowDown: [0, KEY_STEP],
};

interface AvatarEditorProps {
	file: File;
	onSaved: () => Promise<void>;
	onClose: () => void;
}

const AvatarEditor = ({ file, onSaved, onClose }: AvatarEditorProps) => {
	const [url, setUrl] = useState<string | null>(null);
	const [image, setImage] = useState<Size | null>(null);
	const [crop, setCrop] = useState(START);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const imageRef = useRef<HTMLImageElement>(null);
	const frameRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const link = URL.createObjectURL(file);

		setUrl(link);

		return () => URL.revokeObjectURL(link);
	}, [file]);

	useEffect(() => {
		const frame = frameRef.current;

		if (!frame || !image) return;

		const handleWheel = (event: WheelEvent) => {
			event.preventDefault();
			setCrop((current) => zoomTo(image, current, current.zoom * (1 - event.deltaY * WHEEL_SPEED)));
		};

		frame.addEventListener("wheel", handleWheel, { passive: false });

		return () => frame.removeEventListener("wheel", handleWheel);
	}, [image]);

	const move = (x: number, y: number) => {
		if (image) setCrop((current) => keepInside(image, { ...current, x: current.x + x, y: current.y + y }));
	};

	const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
		if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event.movementX, event.movementY);
	};

	const handleKeyDown = (event: KeyboardEvent) => {
		const step = ARROWS[event.key];

		if (!step) return;

		event.preventDefault();
		move(...step);
	};

	const save = async () => {
		setSaving(true);
		setError(null);

		try {
			const avatar = await cutAvatar(imageRef.current!, crop);

			if (!avatar) return setError(t("avatar.cannotOpen"));

			await uploadAvatar(avatar);
			await onSaved();
			onClose();
		} catch (reason) {
			if (!(reason instanceof ApiError)) throw reason;

			setError(reason.message);
		} finally {
			setSaving(false);
		}
	};

	const size = image && shownSize(image, crop.zoom);

	return (
		<Dialog title={t("avatar.title")} onClose={onClose}>
			<div
				ref={frameRef}
				className={styles.frame}
				style={{ width: FRAME, height: FRAME }}
				role="group"
				tabIndex={0}
				aria-label={t("avatar.hint")}
				onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
				onPointerMove={handlePointerMove}
				onKeyDown={handleKeyDown}>
				{url && (
					<img
						ref={imageRef}
						className={styles.photo}
						src={url}
						alt=""
						draggable={false}
						hidden={!size}
						style={size ? { ...size, transform: `translate(-50%, -50%) translate(${crop.x}px, ${crop.y}px)` } : undefined}
						onLoad={({ currentTarget }) =>
							setImage({ width: currentTarget.naturalWidth, height: currentTarget.naturalHeight })
						}
						onError={() => setError(t("avatar.cannotOpen"))}
					/>
				)}
			</div>

			<p className={`${formStyles.hint} ${styles.centered}`}>{t("avatar.hint")}</p>

			<label className={styles.zoom}>
				{t("avatar.zoom")}
				<input
					type="range"
					min={1}
					max={MAX_ZOOM}
					step={0.01}
					value={crop.zoom}
					disabled={!image}
					onChange={(event) => image && setCrop(zoomTo(image, crop, Number(event.target.value)))}
				/>
			</label>

			{error && (
				<p className={formStyles.error} role="alert">
					{error}
				</p>
			)}

			<div className={dialogStyles.actions}>
				<button type="button" className={formStyles.secondaryButton} onClick={onClose}>
					{t("common.cancel")}
				</button>
				<button type="button" className={formStyles.primaryButton} disabled={!image || saving} onClick={save}>
					{t("common.save")}
				</button>
			</div>
		</Dialog>
	);
};

export default AvatarEditor;
