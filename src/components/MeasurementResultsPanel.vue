<!-- 测量结果模块：展示后端任务返回的围度测量结果。 -->
<template>
  <section class="results panel">
    <div class="section-head">
      <div>
        <span class="section-kicker">MEASUREMENT OUTPUT</span>
        <h2>测量结果</h2>
        <p>结果由后端任务返回，单位显示为厘米。</p>
      </div>
      <span class="job-badge" :class="statusTone(jobStateText)">{{ jobStateText }}</span>
    </div>

    <div class="result-grid" :class="{ empty: !hasRenderedResults }">
      <div class="result-cell" v-for="card in renderedResults" :key="card.key">
        <span class="result-label">{{ card.title }}</span>
        <div class="result-values">
          <template v-if="card.rows.length">
            <div class="result-value-row" v-for="row in card.rows" :key="row.label">
              <span>{{ row.label }}</span>
              <strong>{{ row.centimeter }}</strong>
            </div>
          </template>
          <strong v-else class="result-empty">{{ card.empty }}</strong>
        </div>
      </div>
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
  renderedResults: {
    type: Array,
    required: true,
  },
  hasRenderedResults: {
    type: Boolean,
    required: true,
  },
})
</script>
