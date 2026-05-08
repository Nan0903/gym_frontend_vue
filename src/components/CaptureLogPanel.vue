<!-- 拍摄上传模块：展示正背面拍摄、zip 上传、采集进度和运行日志。 -->
<template>
  <section class="controls panel">
    <div class="section-head compact">
      <div>
        <span class="section-kicker">CAPTURE OPERATIONS</span>
        <h2>拍摄与上传</h2>
      </div>
    </div>

    <div class="actions">
      <button type="button" :disabled="captureInProgress" @click="$emit('capture-side', 'front')">拍摄正面</button>
      <button type="button" :disabled="captureInProgress" @click="$emit('capture-side', 'back')">拍摄背面</button>
      <button class="primary" type="button" :disabled="!canUpload || captureInProgress" @click="$emit('package-upload')">
        打包上传
      </button>
    </div>

    <div class="manual-upload">
      <label class="file-drop" for="zip-upload">
        <span class="file-drop-label">手动 ZIP 上传</span>
        <strong>{{ selectedZipName }}</strong>
      </label>
      <input
        id="zip-upload"
        :ref="bindZipInput"
        type="file"
        accept=".zip,application/zip"
        @change="$emit('zip-change', $event)"
      />
      <button class="primary" type="button" :disabled="!selectedZipFile || captureInProgress" @click="$emit('upload-zip')">
        上传 zip
      </button>
    </div>

    <div class="checklist">
      <div class="checkrow" v-for="item in checklist" :key="item.label">
        <span>{{ item.label }}</span>
        <strong :class="statusTone(item.value)">{{ item.value }}</strong>
      </div>
    </div>

    <p v-if="warningText" class="warning">{{ warningText }}</p>
  </section>

  <section class="logs panel">
    <div class="section-head compact">
      <div>
        <span class="section-kicker">SYSTEM LOG</span>
        <h2>运行日志</h2>
      </div>
    </div>
    <pre class="log-panel">{{ logsText }}</pre>
  </section>
</template>

<script setup>
import { statusTone } from '../utils/client'

defineProps({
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
})

defineEmits(['capture-side', 'package-upload', 'zip-change', 'upload-zip'])
</script>
