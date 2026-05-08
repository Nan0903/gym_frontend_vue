<!-- 数据处理模块：展示上传后的后端测量任务进度。 -->
<template>
  <section class="processing-panel panel">
    <div class="section-head">
      <div>
        <span class="section-kicker">MEASUREMENT PIPELINE</span>
        <h2>数据处理中</h2>
        <p>{{ processingMessage }}</p>
      </div>
      <span class="job-badge" :class="statusTone(jobStateText)">{{ jobStateText }}</span>
    </div>

    <div class="progress-wrap" role="progressbar" :aria-valuenow="processingProgress" aria-valuemin="0" aria-valuemax="100">
      <div class="progress-track">
        <span :style="{ width: `${processingProgress}%` }"></span>
      </div>
      <strong>{{ processingProgress }}%</strong>
    </div>

    <div class="pipeline-grid">
      <article v-for="step in processingSteps" :key="step.label" class="pipeline-step">
        <span>{{ step.label }}</span>
        <strong :class="statusTone(step.state)">{{ step.state }}</strong>
        <small>{{ step.detail }}</small>
      </article>
    </div>
  </section>
</template>

<script setup>
import { statusTone } from '../utils/client'

defineProps({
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
})
</script>
