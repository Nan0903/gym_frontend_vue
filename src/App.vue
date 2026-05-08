<template>
  <main class="app-shell">
    <div class="shell-glow shell-glow-a"></div>
    <div class="shell-glow shell-glow-b"></div>

    <SidebarNav
      v-model:active-key="activeView"
      :session-state-text="sessionStateText"
      :job-state-text="jobStateText"
    />

    <section class="content-stage">
      <OverviewView
        v-if="activeView === 'overview'"
        :metrics="metrics"
        :session-state-text="sessionStateText"
        :stream-hint="streamHint"
        :warning-text="warningText"
        @reset-session="resetSession"
      />

      <CaptureView
        v-else-if="activeView === 'capture'"
        :workflow-phase="workflowPhase"
        :capture-in-progress="captureInProgress"
        :can-upload="canUpload"
        :selected-zip-file="selectedZipFile"
        :selected-zip-name="selectedZipName"
        :bind-zip-input="bindZipInput"
        :checklist="checklist"
        :warning-text="warningText"
        :logs-text="logsText"
        :bind-camera-feed="bindCameraFeed"
        :stream-hint="streamHint"
        :job-state-text="jobStateText"
        :processing-progress="processingProgress"
        :processing-message="processingMessage"
        :processing-steps="processingSteps"
        :rendered-results="renderedResults"
        :has-rendered-results="hasRenderedResults"
        @capture-side="captureSide"
        @package-upload="packageAndUpload"
        @zip-change="handleZipFileChange"
        @upload-zip="uploadZip"
        @feed-error="handleFeedError"
        @reset-capture-flow="resetCaptureFlow"
      />
    </section>
  </main>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import SidebarNav from './components/SidebarNav.vue'
import { fetchJson } from './utils/client'
import { useCaptureUpload } from './composables/useCaptureUpload'
import { useHealthStatus } from './composables/useHealthStatus'
import { useMeasurementResults } from './composables/useMeasurementResults'
import { useRgbPreview } from './composables/useRgbPreview'
import CaptureView from './views/CaptureView.vue'
import OverviewView from './views/OverviewView.vue'

let healthTimer = null
const activeView = ref('overview')
const workflowPhase = ref('capture')
const processingStartedAt = ref(0)
const logs = ref([])
const logsText = computed(() => logs.value.join('\n'))
const minProcessingDuration = 1200

function log(message) {
  logs.value = [`[${new Date().toLocaleTimeString()}] ${message}`, ...logs.value].slice(0, 120)
}

const {
  metrics,
  sessionStateText,
  streamHint,
  warningText,
  refreshHealth,
  resetHealthSession,
  setSession,
  setStreamHint,
  setWarning,
} = useHealthStatus()

const { bindCameraFeed, startStream, stopStream, restartStream, pauseForCapture, disposePreview } = useRgbPreview(setStreamHint)

const {
  captureInProgress,
  selectedZipFile,
  bindZipInput,
  checklist,
  canUpload,
  selectedZipName,
  captureSide,
  packageAndUpload,
  handleZipFileChange,
  uploadZip,
  markMeasurementComplete,
  markMeasurementFailed,
  resetCaptureState,
} = useCaptureUpload({
  setSession,
  setWarning,
  log,
  onCaptureStart: ({ label }) => pauseForCapture(label),
  onCaptureFinished: () => {
    refreshHealth().catch((error) => log(`健康检查失败：${error.message}`))
    window.setTimeout(() => {
      if (activeView.value === 'capture' && workflowPhase.value === 'capture') startStream(captureInProgress.value)
    }, 800)
  },
  onUploadStarted: (event) => {
    activeView.value = 'capture'
    workflowPhase.value = 'processing'
    stopStream()
    if (!processingStartedAt.value) processingStartedAt.value = Date.now()
    if (typeof event === 'string') {
      pollJob(event)
      return
    }
    if (event?.stage === 'uploading') {
      markUploading()
      return
    }
    if (event?.stage === 'queued' && event.taskId) {
      pollJob(event.taskId)
      return
    }
    if (event?.stage === 'failed') {
      workflowPhase.value = 'capture'
      processingStartedAt.value = 0
    }
  },
})

const {
  jobStateText,
  renderedResults,
  hasRenderedResults,
  processingProgress,
  processingMessage,
  processingSteps,
  pollJob,
  resetResults,
  markUploading,
} = useMeasurementResults({
  onComplete: async () => {
    markMeasurementComplete()
    await waitForProcessingView()
    workflowPhase.value = 'result'
  },
  onFailed: async (error) => {
    markMeasurementFailed(error)
    await waitForProcessingView()
    workflowPhase.value = 'result'
  },
})

async function waitForProcessingView() {
  const elapsed = Date.now() - processingStartedAt.value
  const remaining = Math.max(0, minProcessingDuration - elapsed)
  if (remaining > 0) await new Promise((resolve) => window.setTimeout(resolve, remaining))
  processingStartedAt.value = 0
}

function handleFeedError() {
  if (!captureInProgress.value) restartStream(captureInProgress.value)
}

async function resetSession() {
  await fetchJson('/api/session/reset', { method: 'POST' }).catch(() => {})
  resetHealthSession()
  resetCaptureState()
  resetResults()
  processingStartedAt.value = 0
  workflowPhase.value = 'capture'
  activeView.value = 'overview'
  stopStream()
  refreshHealth().catch((error) => log(`健康检查失败：${error.message}`))
}

async function resetCaptureFlow() {
  await fetchJson('/api/session/reset', { method: 'POST' }).catch(() => {})
  resetHealthSession()
  resetCaptureState()
  resetResults()
  processingStartedAt.value = 0
  workflowPhase.value = 'capture'
  activeView.value = 'capture'
  await nextTick()
  startStream(captureInProgress.value)
  refreshHealth().catch((error) => log(`健康检查失败：${error.message}`))
}

onMounted(() => {
  refreshHealth()
    .then((health) => {
      if (health.rgb_available && activeView.value === 'capture' && workflowPhase.value === 'capture') {
        startStream(captureInProgress.value)
      }
    })
    .catch((error) => log(`健康检查失败：${error.message}`))
  healthTimer = window.setInterval(() => {
    refreshHealth().catch((error) => log(`健康检查失败：${error.message}`))
  }, 5000)
})

watch(activeView, async (view) => {
  if (view === 'capture' && workflowPhase.value === 'capture') {
    await nextTick()
    startStream(captureInProgress.value)
  } else {
    stopStream()
  }
})

watch(workflowPhase, async (phase) => {
  if (activeView.value !== 'capture') return
  if (phase === 'capture') {
    await nextTick()
    startStream(captureInProgress.value)
  } else {
    stopStream()
  }
})

onBeforeUnmount(() => {
  if (healthTimer) window.clearInterval(healthTimer)
  disposePreview()
})
</script>

<style>
:root {
  color-scheme: light;
  --bg: #edf6ff;
  --panel: rgba(255, 255, 255, 0.88);
  --panel-solid: #ffffff;
  --line: #cfe0ef;
  --line-strong: #9fc2df;
  --text: #102236;
  --muted: #5d7893;
  --accent: #1278c4;
  --accent-2: #58b7e8;
  --accent-soft: #e8f6ff;
  --good: #129b7a;
  --warn: #d28b00;
  --bad: #c83f52;
  --shadow: 0 18px 50px rgba(42, 95, 139, 0.13);
}

* { box-sizing: border-box; }
body {
  margin: 0;
  min-width: 320px;
  background:
    linear-gradient(rgba(255, 255, 255, 0.32) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.32) 1px, transparent 1px),
    radial-gradient(circle at top left, rgba(81, 183, 232, 0.22), transparent 28%),
    radial-gradient(circle at 86% 8%, rgba(18, 120, 196, 0.15), transparent 24%),
    linear-gradient(180deg, #f7fbff 0%, #edf6ff 48%, #eaf3fb 100%);
  background-size: 32px 32px, 32px 32px, auto, auto, auto;
  color: var(--text);
  font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
}
button, input { font: inherit; }
button {
  min-height: 44px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: linear-gradient(180deg, #ffffff, #f4f9fd);
  color: var(--text);
  padding: 0 16px;
  cursor: pointer;
  transition: border-color 0.2s ease, transform 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}
button:hover:enabled {
  border-color: var(--line-strong);
  transform: translateY(-1px);
  box-shadow: 0 10px 22px rgba(50, 112, 160, 0.13);
}
button:disabled { cursor: not-allowed; opacity: 0.55; }
button.primary {
  background: linear-gradient(135deg, #1885cf, #6bc7e9);
  border-color: #1885cf;
  color: #fff;
  box-shadow: 0 12px 24px rgba(18, 120, 196, 0.22);
}
button.ghost {
  background: rgba(255, 255, 255, 0.55);
  color: var(--accent);
}
code { font-family: Consolas, 'Courier New', monospace; }

.app-shell {
  position: relative;
  display: grid;
  grid-template-columns: 286px minmax(0, 1fr);
  gap: 18px;
  max-width: 1540px;
  min-height: 100vh;
  margin: 0 auto;
  padding: 24px;
}
.content-stage,
.side-nav {
  position: relative;
  z-index: 1;
}
.content-stage {
  min-width: 0;
}
.view-shell {
  display: grid;
  gap: 16px;
}
.side-nav {
  position: sticky;
  top: 24px;
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: 20px;
  height: calc(100vh - 48px);
  padding: 18px;
  overflow: hidden;
  border: 1px solid rgba(159, 194, 223, 0.78);
  border-radius: 8px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.94), rgba(240, 248, 255, 0.88)),
    linear-gradient(135deg, rgba(18, 120, 196, 0.14), transparent 34%);
  box-shadow: var(--shadow);
  backdrop-filter: blur(18px);
}
.side-nav::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(180deg, rgba(88, 183, 232, 0.12), transparent 22%),
    repeating-linear-gradient(180deg, rgba(18, 120, 196, 0.05) 0 1px, transparent 1px 12px);
}
.side-brand,
.nav-list,
.side-status {
  position: relative;
  z-index: 1;
}
.side-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}
.brand-mark {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(18, 120, 196, 0.28);
  border-radius: 8px;
  background: linear-gradient(135deg, #e9f7ff, #ffffff);
  color: var(--accent);
  font-size: 13px;
  font-weight: 900;
}
.side-brand strong {
  display: block;
  color: #0a2138;
  font-size: 18px;
}
.side-brand small,
.nav-copy small,
.side-status small {
  color: var(--muted);
}
.nav-list {
  display: grid;
  align-content: start;
  gap: 10px;
}
.nav-item {
  min-height: 76px;
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  align-items: center;
  gap: 10px;
  padding: 12px;
  text-align: left;
  background: rgba(255, 255, 255, 0.56);
}
.nav-item.active {
  border-color: rgba(18, 120, 196, 0.55);
  background: linear-gradient(135deg, rgba(232, 246, 255, 0.96), rgba(255, 255, 255, 0.88));
  box-shadow: 0 12px 28px rgba(18, 120, 196, 0.14);
}
.nav-index {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: rgba(18, 120, 196, 0.09);
  color: var(--accent);
  font-weight: 900;
}
.nav-copy {
  min-width: 0;
  display: grid;
  gap: 4px;
}
.nav-copy strong {
  color: var(--text);
  font-size: 15px;
}
.side-status {
  display: grid;
  gap: 8px;
  padding: 14px;
  border: 1px solid rgba(18, 120, 196, 0.16);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.66);
}
.side-status span {
  color: var(--muted);
  font-size: 12px;
}
.side-status strong,
.side-status small {
  min-width: 0;
  overflow-wrap: anywhere;
}
.view-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  padding: 20px;
  border: 1px solid rgba(207, 224, 239, 0.84);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.72);
}
.view-header h1 {
  margin: 0;
  color: #0a2138;
  font-size: 34px;
  line-height: 1.1;
}
.step-rail {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}
.step-rail span {
  min-height: 34px;
  display: inline-flex;
  align-items: center;
  padding: 0 12px;
  border: 1px solid rgba(18, 120, 196, 0.16);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.78);
  font-size: 12px;
  font-weight: 800;
}
.shell-glow {
  position: fixed;
  width: 360px;
  height: 360px;
  border-radius: 50%;
  filter: blur(110px);
  pointer-events: none;
  opacity: 0.55;
}
.shell-glow-a {
  top: -90px;
  left: -120px;
  background: rgba(88, 183, 232, 0.34);
}
.shell-glow-b {
  top: 160px;
  right: -120px;
  background: rgba(18, 120, 196, 0.18);
}
.panel {
  position: relative;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(248, 252, 255, 0.86));
  border: 1px solid var(--line);
  border-radius: 8px;
  box-shadow: var(--shadow);
  backdrop-filter: blur(18px);
}
.panel::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.8), transparent 28%, transparent 76%, rgba(88, 183, 232, 0.13)),
    linear-gradient(90deg, rgba(18, 120, 196, 0.11), transparent 16%);
}
.service-flow {
  padding: 20px;
}
.flow-line {
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.flow-line::before {
  content: '';
  position: absolute;
  top: 34px;
  left: 9%;
  right: 9%;
  height: 2px;
  background: linear-gradient(90deg, transparent, rgba(18, 120, 196, 0.36), transparent);
}
.flow-node {
  position: relative;
  z-index: 1;
  min-height: 132px;
  display: grid;
  gap: 8px;
  align-content: center;
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.82);
}
.flow-node::before {
  content: '';
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--accent-2);
  box-shadow: 0 0 0 6px rgba(88, 183, 232, 0.14);
}
.flow-node span,
.flow-node small {
  color: var(--muted);
}
.flow-node strong {
  font-size: 22px;
}
.processing-panel {
  min-height: 520px;
  padding: 24px;
}
.progress-wrap {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 72px;
  gap: 14px;
  align-items: center;
  margin: 26px 0 18px;
}
.progress-track {
  height: 16px;
  overflow: hidden;
  border: 1px solid rgba(18, 120, 196, 0.18);
  border-radius: 999px;
  background: linear-gradient(180deg, #edf7ff, #ffffff);
}
.progress-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #1885cf, #58b7e8, #129b7a);
  box-shadow: 0 0 18px rgba(88, 183, 232, 0.42);
  transition: width 0.3s ease;
}
.progress-wrap strong {
  color: var(--accent);
  font-size: 24px;
  text-align: right;
}
.pipeline-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-top: 18px;
}
.pipeline-step {
  min-height: 148px;
  display: grid;
  gap: 8px;
  align-content: center;
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.76);
}
.pipeline-step span,
.pipeline-step small {
  color: var(--muted);
}
.pipeline-step strong {
  font-size: 22px;
}
.capture-result-view {
  display: grid;
  gap: 16px;
}
.result-toolbar {
  align-items: center;
}
.hero-panel {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(320px, 0.9fr);
  gap: 24px;
  padding: 28px;
}
.hero-copy h1,
.section-head h2 {
  margin: 0;
  color: #0a2138;
  font-size: 34px;
  line-height: 1.08;
}
.hero-copy p,
.section-head p {
  margin: 14px 0 0;
  color: var(--muted);
  font-size: 16px;
  line-height: 1.65;
}
.eyebrow,
.section-kicker,
.metric-kicker {
  display: inline-block;
  margin-bottom: 10px;
  color: var(--accent);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0;
}
.hero-meta,
.hero-chip-group,
.command-stack {
  display: grid;
  gap: 14px;
}
.hero-meta { align-content: space-between; }
.hero-actions {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.hero-chip-group {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.hero-chip,
.session-card,
.metric-card,
.checkrow,
.result-cell {
  background: rgba(255, 255, 255, 0.74);
  border: 1px solid var(--line);
  border-radius: 8px;
}
.hero-chip,
.session-card {
  min-height: 108px;
  padding: 16px 18px;
  display: grid;
  align-content: space-between;
}
.hero-chip span,
.session-card span,
.metric-label,
.result-label {
  color: var(--muted);
  font-size: 13px;
}
.hero-chip strong,
.session-card strong {
  color: var(--text);
  font-size: 20px;
}
.session-card small {
  color: var(--muted);
  line-height: 1.45;
}
.status-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 14px;
  margin-top: 16px;
}
.metric-card {
  min-height: 112px;
  padding: 16px;
  display: grid;
  align-content: space-between;
  min-width: 0;
  overflow: hidden;
}
.metric-label { font-size: 14px; }
.metric-value {
  font-size: 26px;
  font-weight: 800;
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
  word-break: break-word;
  line-height: 1.18;
}
.workspace {
  display: grid;
  grid-template-columns: minmax(0, 1.56fr) minmax(360px, 0.82fr);
  gap: 16px;
  margin-top: 16px;
}
.viewer,
.controls,
.logs,
.results {
  padding: 20px;
}
.section-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 16px;
}
.section-head.compact h2 { font-size: 24px; }
.feed-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border-radius: 8px;
  border: 1px solid var(--line);
  background:
    linear-gradient(180deg, rgba(241, 248, 253, 0.95), rgba(229, 242, 251, 0.92)),
    radial-gradient(circle at top, rgba(88, 183, 232, 0.14), transparent 35%);
}
.job-badge {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid rgba(18, 120, 196, 0.18);
  background: rgba(255, 255, 255, 0.82);
  color: var(--accent);
  font-size: 12px;
  font-weight: 800;
  box-shadow: 0 8px 18px rgba(44, 109, 160, 0.12);
}
.feed-frame img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
.feed-frame img { object-fit: cover; }
.actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 14px;
}
.manual-upload {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
  align-items: center;
  margin-bottom: 14px;
}
.manual-upload input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.file-drop {
  min-width: 0;
  min-height: 68px;
  padding: 12px 14px;
  display: grid;
  gap: 6px;
  align-content: center;
  border: 1px dashed rgba(18, 120, 196, 0.34);
  border-radius: 8px;
  background: rgba(244, 250, 255, 0.86);
  cursor: pointer;
}
.file-drop-label {
  color: var(--muted);
  font-size: 12px;
}
.file-drop strong {
  overflow: hidden;
  color: var(--text);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.checklist {
  display: grid;
  gap: 10px;
}
.checkrow {
  min-height: 60px;
  padding: 12px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.warning {
  margin: 14px 0 0;
  border: 1px solid rgba(200, 63, 82, 0.25);
  background: rgba(255, 238, 241, 0.82);
  color: var(--bad);
  border-radius: 8px;
  padding: 12px 14px;
}
.log-panel {
  margin: 0;
  min-height: 260px;
  max-height: 360px;
  overflow: auto;
  border: 1px solid #bed8ee;
  border-radius: 8px;
  background: linear-gradient(180deg, #f8fcff, #edf7ff);
  color: #224461;
  padding: 14px;
  font-family: Consolas, 'Courier New', monospace;
  font-size: 13px;
  line-height: 1.55;
  white-space: pre-wrap;
}
.results { min-height: 520px; }
.result-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.result-cell {
  min-height: 168px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.result-values { display: grid; gap: 12px; }
.result-value-row {
  display: grid;
  grid-template-columns: 62px minmax(0, 1fr);
  gap: 4px 10px;
  align-items: baseline;
}
.result-value-row span {
  color: var(--muted);
  font-size: 13px;
}
.result-value-row strong {
  color: var(--text);
  font-size: 22px;
  text-align: right;
}
.result-empty {
  color: var(--muted);
  font-size: 14px;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.is-good { color: var(--good); }
.is-warn { color: var(--warn); }
.is-bad { color: var(--bad); }
.is-neutral { color: var(--text); }

@media (max-width: 1180px) {
  .app-shell {
    grid-template-columns: 1fr;
  }
  .side-nav {
    position: relative;
    top: 0;
    height: auto;
  }
  .nav-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .hero-panel,
  .status-grid,
  .flow-line,
  .pipeline-grid {
    grid-template-columns: 1fr 1fr;
  }
  .workspace {
    grid-template-columns: 1fr;
  }
  .result-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 860px) {
  .app-shell { padding: 16px; }
  .nav-list,
  .hero-panel,
  .status-grid,
  .flow-line,
  .pipeline-grid,
  .result-grid,
  .actions,
  .manual-upload,
  .hero-chip-group {
    grid-template-columns: 1fr;
  }
  .section-head {
    flex-direction: column;
    align-items: stretch;
  }
  .view-header {
    flex-direction: column;
    align-items: stretch;
  }
  .step-rail {
    justify-content: flex-start;
  }
  .progress-wrap {
    grid-template-columns: 1fr;
  }
  .progress-wrap strong {
    text-align: left;
  }
  .hero-copy h1,
  .section-head h2,
  .view-header h1 {
    font-size: 28px;
  }
}
</style>
