<!-- 顶部概览模块：展示系统标题、服务链路、当前会话和整体状态卡片。 -->
<template>
  <section class="hero-panel panel">
    <div class="hero-copy">
      <span class="eyebrow">LOCAL RGBD CONTROL SURFACE</span>
      <h1>RGBD 采集与测量上传</h1>
    </div>

    <div class="hero-meta">
      <div class="hero-chip-group">
        <div class="hero-chip">
          <span>采集链路</span>
          <strong>7000 本地服务</strong>
        </div>
        <div class="hero-chip">
          <span>测量链路</span>
          <strong>8000 后端服务</strong>
        </div>
      </div>

      <div class="hero-actions">
        <div class="session-card">
          <span>当前会话</span>
          <strong>{{ sessionStateText }}</strong>
          <small>{{ streamHint }}</small>
        </div>
        <button class="ghost" type="button" @click="$emit('reset-session')">重置会话</button>
      </div>
    </div>
  </section>

  <section class="status-grid">
    <article class="metric-card panel" v-for="metric in metrics" :key="metric.label">
      <span class="metric-kicker">SYSTEM</span>
      <span class="metric-label">{{ metric.label }}</span>
      <strong class="metric-value" :class="statusTone(metric.value)">{{ metric.value }}</strong>
    </article>
  </section>
</template>

<script setup>
import { statusTone } from '../utils/client'

defineProps({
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
})

defineEmits(['reset-session'])
</script>
