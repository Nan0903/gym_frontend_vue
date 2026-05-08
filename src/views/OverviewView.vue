<!-- 顶部概览页面：展示系统标题、服务链路、当前会话和整体状态卡片。 -->
<template>
  <section class="view-shell">
    <HeroStatusPanel
      :metrics="metrics"
      :session-state-text="sessionStateText"
      :stream-hint="streamHint"
      @reset-session="$emit('reset-session')"
    />

    <section class="service-flow panel">
      <div class="section-head">
        <div>
          <span class="section-kicker">SERVICE CHAIN</span>
          <h2>服务链路</h2>
          <p>前端页面通过本地服务完成 RGBD 采集，再把数据交给后端测量任务。</p>
        </div>
      </div>

      <div class="flow-line">
        <article v-for="node in flowNodes" :key="node.label" class="flow-node">
          <span>{{ node.label }}</span>
          <strong :class="statusTone(node.value)">{{ node.value }}</strong>
          <small>{{ node.detail }}</small>
        </article>
      </div>

      <p v-if="warningText" class="warning">{{ warningText }}</p>
    </section>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import HeroStatusPanel from '../components/HeroStatusPanel.vue'
import { statusTone } from '../utils/client'

const props = defineProps({
  metrics: {
    type: Array,
    required: true,
  },
  sessionStateText: {
    type: String,
    required: true,
  },
  streamHint: {
    type: String,
    required: true,
  },
  warningText: {
    type: String,
    required: true,
  },
})

defineEmits(['reset-session'])

const metricMap = computed(() => Object.fromEntries(props.metrics.map((item) => [item.label, item.value])))

const flowNodes = computed(() => [
  { label: '前端页面', value: '在线', detail: 'Vue 控制界面' },
  { label: '本地服务 7000', value: metricMap.value['本地服务'] || '等待中', detail: '相机采集与打包' },
  { label: 'RGB 相机', value: metricMap.value['RGB 相机'] || '等待中', detail: '实时预览输入' },
  { label: '后端服务 8000', value: metricMap.value['后端服务'] || '等待中', detail: '围度测量任务' },
])
</script>
