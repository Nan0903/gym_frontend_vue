<!-- 实时预览模块：展示 RGB 摄像头实时画面。 -->
<template>
  <div class="viewer panel">
    <div class="section-head">
      <div>
        <span class="section-kicker">LIVE SENSOR FEED</span>
        <h2>实时预览</h2>
        <p>{{ streamHint }}</p>
      </div>
    </div>

    <div class="feed-frame">
      <img :ref="bindCameraFeed" alt="RGB 实时画面" @error="$emit('feed-error')" />
    </div>
  </div>
</template>

<script setup>
defineProps({
  bindCameraFeed: {
    type: Function,
    required: true,
  },
  streamHint: {
    type: String,
    required: true,
  },
})

defineEmits(['feed-error'])
</script>
