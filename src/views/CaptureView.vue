<!-- 采集上传页面：管理 RGB 实时预览、正背面拍摄、zip 上传、采集进度和运行日志。 -->
<template>
  <section class="view-shell">
    <header class="view-header">
      <div>
        <span class="section-kicker">CAPTURE WORKSPACE</span>
        <h1>{{ titleText }}</h1>
      </div>
      <div class="step-rail" aria-label="采集步骤">
        <span v-for="item in checklist" :key="item.label" :class="statusTone(item.value)">
          {{ item.label }}：{{ item.value }}
        </span>
      </div>
    </header>

    <section v-if="workflowPhase === 'capture'" class="workspace">
      <LivePreviewPanel :bind-camera-feed="bindCameraFeed" :stream-hint="streamHint" @feed-error="$emit('feed-error')" />

      <aside class="command-stack">
        <CaptureLogPanel
          :capture-in-progress="captureInProgress"
          :can-upload="canUpload"
          :selected-zip-file="selectedZipFile"
          :selected-zip-name="selectedZipName"
          :bind-zip-input="bindZipInput"
          :checklist="checklist"
          :warning-text="warningText"
          :logs-text="logsText"
          @capture-side="$emit('capture-side', $event)"
          @package-upload="$emit('package-upload')"
          @zip-change="$emit('zip-change', $event)"
          @upload-zip="$emit('upload-zip')"
        />
      </aside>
    </section>

    <MeasurementProcessingPanel
      v-else-if="workflowPhase === 'processing'"
      :job-state-text="jobStateText"
      :processing-progress="processingProgress"
      :processing-message="processingMessage"
      :processing-steps="processingSteps"
    />

    <section v-else class="capture-result-view">
      <div class="view-header result-toolbar">
        <div>
          <span class="section-kicker">RESULT SUMMARY</span>
          <h1>此次测量结果</h1>
        </div>
        <button class="primary" type="button" @click="$emit('reset-capture-flow')">返回采集并重置会话</button>
      </div>

      <MeasurementResultsPanel
        :job-state-text="jobStateText"
        :rendered-results="renderedResults"
        :has-rendered-results="hasRenderedResults"
      />
    </section>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import CaptureLogPanel from '../components/CaptureLogPanel.vue'
import LivePreviewPanel from '../components/LivePreviewPanel.vue'
import MeasurementProcessingPanel from '../components/MeasurementProcessingPanel.vue'
import MeasurementResultsPanel from '../components/MeasurementResultsPanel.vue'
import { statusTone } from '../utils/client'

const props = defineProps({
  workflowPhase: {
    type: String,
    required: true,
  },
  captureInProgress: {
    type: Boolean,
    required: true,
  },
  canUpload: {
    type: Boolean,
    required: true,
  },
  selectedZipFile: {
    type: File,
    default: null,
  },
  selectedZipName: {
    type: String,
    required: true,
  },
  bindZipInput: {
    type: Function,
    required: true,
  },
  checklist: {
    type: Array,
    required: true,
  },
  warningText: {
    type: String,
    required: true,
  },
  logsText: {
    type: String,
    required: true,
  },
  bindCameraFeed: {
    type: Function,
    required: true,
  },
  streamHint: {
    type: String,
    required: true,
  },
  jobStateText: {
    type: String,
    required: true,
  },
  processingProgress: {
    type: Number,
    required: true,
  },
  processingMessage: {
    type: String,
    required: true,
  },
  processingSteps: {
    type: Array,
    required: true,
  },
  renderedResults: {
    type: Array,
    required: true,
  },
  hasRenderedResults: {
    type: Boolean,
    required: true,
  },
})

defineEmits(['capture-side', 'package-upload', 'zip-change', 'upload-zip', 'feed-error', 'reset-capture-flow'])

const titleText = computed(() => {
  if (props.workflowPhase === 'processing') return '数据处理'
  if (props.workflowPhase === 'result') return '测量结果'
  return '采集上传'
})
</script>
