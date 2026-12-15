import { OLD_PICTURES } from "./config";

const isOld = (url: string) => OLD_PICTURES.some((prefix) => url.startsWith(prefix));

export const shownPicture = (url: string | null) => (url && !isOld(url) ? url : null);
