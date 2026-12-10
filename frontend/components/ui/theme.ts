export const THEMES = ["light", "dark", "black"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_KEY = "moneta.theme";

/** Runs in <head> before paint: saved choice, else the OS preference. */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="light"&&t!=="dark"&&t!=="black"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}})()`;
