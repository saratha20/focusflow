// How the user's name is shown on screen. Display only: the saved name is never changed.

/**
 * Each word starts with a capital letter: "bannishika banerjee" → "Bannishika Banerjee".
 * The rest of each word is left as typed (so "McDonald" stays "McDonald"), and extra spaces
 * are tidied up.
 */
export function displayName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toLocaleUpperCase() + word.slice(1))
    .join(' ');
}
