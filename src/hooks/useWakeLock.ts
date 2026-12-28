import { useEffect } from 'react'

/** Keeps the screen on while the component is shown. */
export function useWakeLock() {
  useEffect(() => {
    let wakeLock: WakeLockSentinel | null = null
    let isActive = true

    async function keepScreenOn() {
      // Older browsers don't have wake lock. The screen then turns off as usual.
      if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') {
        return
      }

      try {
        const newWakeLock = await navigator.wakeLock.request('screen')

        // The user may have left the page while we were waiting.
        if (!isActive) {
          await newWakeLock.release()
          return
        }

        wakeLock = newWakeLock
      } catch (error) {
        // Phones refuse this in battery saver mode, which is fine.
        console.info('The screen can’t be kept on', error)
      }
    }

    // The phone drops the lock when the app is hidden, so ask again on return.
    document.addEventListener('visibilitychange', keepScreenOn)
    keepScreenOn()

    return () => {
      isActive = false
      document.removeEventListener('visibilitychange', keepScreenOn)
      wakeLock?.release()
    }
  }, [])
}
