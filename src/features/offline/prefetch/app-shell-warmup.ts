import { WARM_APP_SHELL_MESSAGE } from '@/app/sw-runtime'

type WorkerContainer = Pick<ServiceWorkerContainer, 'controller'>

/**
 * Ask the controlling worker to cache the inbox HTML of the current locale.
 * After login the inbox is reached with `router.push` (no document request),
 * so without this the first offline start would show `/~offline`.
 */
export function requestAppShellWarmup(
  container: WorkerContainer | undefined = typeof navigator === 'undefined'
    ? undefined
    : navigator.serviceWorker
): boolean {
  const controller = container?.controller
  if (!controller) return false
  controller.postMessage({ type: WARM_APP_SHELL_MESSAGE })
  return true
}
