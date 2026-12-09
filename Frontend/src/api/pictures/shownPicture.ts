import { OLD_PICTURES } from "./config";

const isOld = (url: string) => OLD_PICTURES.some((prefix) => url.startsWith(prefix));

/** The link to show, or null for a word without a picture. */
export const shownPicture = (url: string | null) => (url && !isOld(url) ? url : null);
