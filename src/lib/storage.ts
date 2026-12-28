/** True when the app was opened from the home screen instead of a browser tab. */
export function isInstalledApp(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches
}

/**
 * Asks the browser not to clear our data when the phone is low on space.
 * The browser may say no. The app still works then, so this never throws.
 */
export async function requestPersistentStorage(): Promise<void> {
  try {
    // Missing in older browsers and on pages without HTTPS.
    await navigator.storage?.persist?.()
  } catch (error) {
    console.warn('Could not ask for persistent storage', error)
  }
}
