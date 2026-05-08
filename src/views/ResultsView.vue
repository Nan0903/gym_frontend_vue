<!-- 测量结果页面：展示后端任务返回的围度测量结果。 -->
<template>
  <section class="view-shell">
    <header class="view-header">
      <div>
        <span class="section-kicker">RESULT WORKSPACE</span>
        <h1>测量结果</h1>
      </div>
      <button class="ghost" type="button" @click="$emit('go-capture')">返回采集</button>
    </header>

    <MeasurementResultsPanel
      :job-state-text="jobStateText"
      :rendered-results="renderedResults"
      :has-rendered-results="hasRenderedResults"
    />
  </section>
</template>

<script setup>
import MeasurementResultsPanel from '../components/MeasurementResultsPanel.vue'

defineProps({
  jobStateText: {
    type: String,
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

defineEmits(['go-capture'])
</script>
