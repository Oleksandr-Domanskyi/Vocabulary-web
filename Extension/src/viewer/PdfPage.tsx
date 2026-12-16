import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { ChevronDown, ChevronUp, Download, ExternalLink, Minus, Plus, Search, type LucideIcon } from "lucide-react";

import { t } from "../shared/i18n";
import { openDocument, type PdfControls, type SearchState } from "./document";
import { leaveToChrome, type PdfSource } from "./source";

interface IconButtonProps {
	icon: LucideIcon;
	label: string;
	disabled?: boolean;
	onClick: () => void;
}

const IconButton = ({ icon: Icon, label, disabled, onClick }: IconButtonProps) => (
	<button type="button" title={label} aria-label={label} disabled={disabled} onClick={onClick}>
		<Icon size={18} aria-hidden="true" />
	</button>
);

interface PdfPageProps {
	source: PdfSource;
	onFail: () => void;
}

const PdfPage = ({ source, onFail }: PdfPageProps) => {
	const failRef = useRef(onFail);
	const containerRef = useRef<HTMLDivElement>(null);
	const searchRef = useRef<HTMLInputElement>(null);
	const [controls, setControls] = useState<PdfControls | null>(null);
	const [page, setPage] = useState(1);
	const [typedPage, setTypedPage] = useState<string | null>(null);
	const [scale, setScale] = useState(1);
	const [query, setQuery] = useState("");
	const [search, setSearch] = useState<SearchState | null>(null);

	useEffect(() => {
		let closed = false;
		let opened: PdfControls | null = null;

		openDocument(containerRef.current!, source, { onPage: setPage, onScale: setScale, onSearch: setSearch }).then(
			(loaded) => {
				if (closed) return loaded.close();

				opened = loaded;
				setControls(loaded);
				if (loaded.title) document.title = loaded.title;
			},
			() => {
				if (!closed) failRef.current();
			},
		);

		return () => {
			closed = true;
			opened?.close();
		};
	}, [source]);

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;

			const actions: Record<string, () => void> = {
				KeyF: () => searchRef.current?.select(),
				...(source.link ? { KeyP: () => leaveToChrome(source) } : {}),
				KeyS: () => void controls?.download(),
				Equal: () => controls?.zoom(1),
				NumpadAdd: () => controls?.zoom(1),
				Minus: () => controls?.zoom(-1),
				NumpadSubtract: () => controls?.zoom(-1),
			};
			const action = actions[event.code];

			if (!action) return;

			event.preventDefault();
			action();
		};

		window.addEventListener("keydown", handleKeyDown);

		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [controls, source]);

	const goToTyped = () => {
		const number = Number(typedPage);

		if (typedPage && controls && number >= 1 && number <= controls.pages) controls.goTo(number);
		setTypedPage(null);
	};

	const find = (text: string, backwards?: boolean) => {
		setQuery(text);
		if (!text) setSearch(null);
		controls?.find(text, backwards);
	};

	const handleSearchKey = (event: ReactKeyboardEvent<HTMLInputElement>) => {
		if (event.key === "Enter") find(query, event.shiftKey);

		if (event.key === "Escape") {
			find("");
			event.currentTarget.blur();
		}
	};

	const searchResult =
		!query || !search ? null
		: search.total > 0 ? `${search.current}/${search.total}`
		: search.pending ? "…"
		: t("viewer.notFound");

	return (
		<>
			<header className="bar">
				<h1 className="name" title={source.link || source.name}>
					{source.name}
				</h1>

				<div className="group">
					<input
						className="page-number"
						aria-label={t("viewer.page")}
						inputMode="numeric"
						value={typedPage ?? page}
						disabled={!controls}
						onChange={(event) => setTypedPage(event.target.value.replace(/\D/g, ""))}
						onFocus={(event) => event.target.select()}
						onBlur={goToTyped}
						onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
					/>
					<span className="muted">/ {controls?.pages ?? "…"}</span>
				</div>

				<div className="group">
					<IconButton icon={Minus} label={t("viewer.zoomOut")} onClick={() => controls?.zoom(-1)} />
					<button type="button" className="scale" title={t("viewer.fit")} onClick={() => controls?.fit()}>
						{Math.round(scale * 100)}%
					</button>
					<IconButton icon={Plus} label={t("viewer.zoomIn")} onClick={() => controls?.zoom(1)} />
				</div>

				<div className="group search" role="search">
					<Search size={18} aria-hidden="true" />
					<input
						ref={searchRef}
						type="text"
						placeholder={t("viewer.search")}
						aria-label={t("viewer.search")}
						value={query}
						onChange={(event) => find(event.target.value)}
						onKeyDown={handleSearchKey}
					/>
					{searchResult && (
						<span className="muted" role="status">
							{searchResult}
						</span>
					)}
					<IconButton icon={ChevronUp} label={t("viewer.previous")} disabled={!query} onClick={() => find(query, true)} />
					<IconButton icon={ChevronDown} label={t("viewer.next")} disabled={!query} onClick={() => find(query, false)} />
				</div>

				<div className="group end">
					<IconButton icon={Download} label={t("viewer.download")} disabled={!controls} onClick={() => void controls?.download()} />
					{source.link && (
						<button type="button" className="in-browser" title={t("viewer.inBrowser")} onClick={() => leaveToChrome(source)}>
							<ExternalLink size={18} aria-hidden="true" />
							<span>{t("viewer.inBrowser")}</span>
						</button>
					)}
				</div>
			</header>

			<main className="stage">
				<div ref={containerRef} className="pages" tabIndex={0}>
					<div className="pdfViewer" />
				</div>

				{!controls && (
					<p className="loading" role="status">
						{t("viewer.loading")}
					</p>
				)}
			</main>
		</>
	);
};

export default PdfPage;
