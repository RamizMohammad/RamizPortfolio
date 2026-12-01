/** Easter-egg ids and the trigger, kept apart from EasterEggs so anything can report a find without loading it up front. */
export const EGG_IDS = ["konami", "sudo", "hire", "honk", "leet", "night", "console", "wave"] as const;
export type EggId = (typeof EGG_IDS)[number];

export const findEgg = (id: EggId) => window.dispatchEvent(new CustomEvent("egg", { detail: id }));
