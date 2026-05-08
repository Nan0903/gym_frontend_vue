import { computed, ref } from 'vue'
import { fetchJson } from '../utils/client'

export function useHealthStatus() {
  const serviceStateText = ref('等待中')
  const cameraStateText = ref('等待中')
  const depthStateText = ref('等待中')
  const backendStateText = ref('等待中')
  const sessionStateText = ref('未开始')
  const streamHint = ref('正在等待本地采集服务')
  const warningText = ref('')

  const metrics = computed(() => [
    { label: '本地服务', value: serviceStateText.value },
    { label: 'RGB 相机', value: cameraStateText.value },
    { label: 'Depth', value: depthStateText.value },
    { label: '后端服务', value: backendStateText.value },
    { label: '当前会话', value: sessionStateText.value },
  ])

  async function refreshHealth() {
    try {
      const health = await fetchJson('/api/health')
      serviceStateText.value = '正常'
      cameraStateText.value = health.rgb_available ? '可用' : '不可用'
      depthStateText.value = health.depth_available ? '可用' : '未就绪'
      backendStateText.value = health.backend_reachable ? '可达' : '不可达'
      sessionStateText.value = health.active_session_id || '未开始'
      warningText.value = health.camera_detail && !health.rgb_available ? health.camera_detail : ''
      return health
    } catch (error) {
      serviceStateText.value = '异常'
      cameraStateText.value = '未知'
      depthStateText.value = '未知'
      backendStateText.value = '未知'
      streamHint.value = '无法连接本地采集服务，请确认 7000 服务已启动'
      warningText.value = ''
      throw error
    }
  }

  function setSession(sessionId) {
    sessionStateText.value = sessionId || '未开始'
  }

  function setStreamHint(text) {
    streamHint.value = text
  }

  function setWarning(text) {
    warningText.value = text || ''
  }

  function resetHealthSession() {
    sessionStateText.value = '未开始'
    warningText.value = ''
    streamHint.value = '当前会话已重置'
  }

  return {
    metrics,
    sessionStateText,
    streamHint,
    warningText,
    refreshHealth,
    resetHealthSession,
    setSession,
    setStreamHint,
    setWarning,
  }
}
