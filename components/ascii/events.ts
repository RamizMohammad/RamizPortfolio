/** Text-mode helpers, kept apart from AsciiMode so importing them doesn't load the whole mode up front. */
export const ASCII_KEY = "ramiz-ascii";

/** Runs in <head>: keeps text mode on across pages for the rest of the visit. */
export const asciiScript = `try{if(sessionStorage.getItem('${ASCII_KEY}'))document.documentElement.dataset.ascii=''}catch(e){}`;

/** Starts the boot from anywhere: the terminal, the command menu. */
export const bootAscii = () => window.dispatchEvent(new Event("boot-ascii"));
