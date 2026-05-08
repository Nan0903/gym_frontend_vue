<!-- 左侧导航模块：切换概览和采集上传页面。 -->
<template>
  <aside class="side-nav">
    <div class="side-brand">
      <span class="brand-mark">RGBD</span>
      <div>
        <strong>体测采集台</strong>
        <small>Local Control</small>
      </div>
    </div>

    <nav class="nav-list" aria-label="页面导航">
      <button
        v-for="item in items"
        :key="item.key"
        class="nav-item"
        :class="{ active: item.key === activeKey }"
        type="button"
        @click="$emit('update:activeKey', item.key)"
      >
        <span class="nav-index">{{ item.index }}</span>
        <span class="nav-copy">
          <strong>{{ item.title }}</strong>
          <small>{{ item.subtitle }}</small>
        </span>
      </button>
    </nav>

    <div class="side-status">
      <span>当前会话</span>
      <strong>{{ sessionStateText }}</strong>
      <small>{{ jobStateText }}</small>
    </div>
  </aside>
</template>

<script setup>
const items = [
  { key: 'overview', index: '01', title: '顶部概览', subtitle: '链路与整体状态' },
  { key: 'capture', index: '02', title: '采集上传', subtitle: 'RGB 预览与拍摄' },
]

defineProps({
  activeKey: {
    type: String,
    required: true,
  },
  sessionStateText: {
    type: String,
    required: true,
  },
  jobStateText: {
    type: String,
    required: true,
  },
})

defineEmits(['update:activeKey'])
</script>
