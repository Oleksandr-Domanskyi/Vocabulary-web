export const inFirefox = chrome.runtime.getURL("").startsWith("moz-extension:");

export const inOpera = navigator.userAgent.includes(" OPR/");
