import { ref } from 'vue'

export function useRgbPreview(setStreamHint) {
  const cameraFeed = ref(null)
  let streamRetryTimer = null

  function bindCameraFeed(element) {
    cameraFeed.value = element
  }

  function stopStream() {
    if (streamRetryTimer) window.clearTimeout(streamRetryTimer)
    streamRetryTimer = null
    if (cameraFeed.value) cameraFeed.value.removeAttribute('src')
  }

  function startStream(captureInProgress = false) {
    if (captureInProgress) return
    setStreamHint('实时 RGB 预览中')
    if (cameraFeed.value) cameraFeed.value.src = `/api/camera/stream?ts=${Date.now()}`
  }

  function restartStream(captureInProgress = false, delay = 1200) {
    stopStream()
    streamRetryTimer = window.setTimeout(() => startStream(captureInProgress), delay)
  }

  function pauseForCapture(label) {
    stopStream()
    setStreamHint(`正在拍摄${label}`)
  }

  function disposePreview() {
    stopStream()
  }

  return {
    cameraFeed,
    bindCameraFeed,
    startStream,
    stopStream,
    restartStream,
    pauseForCapture,
    disposePreview,
  }
}
