import { computed, ref } from 'vue'
import { fetchJson } from '../utils/client'

export function useCaptureUpload({ setSession, setWarning, log, onCaptureStart, onCaptureFinished, onUploadStarted }) {
  const frontStateText = ref('未拍摄')
  const backStateText = ref('未拍摄')
  const uploadStateText = ref('未上传')
  const captureInProgress = ref(false)
  const frontCaptured = ref(false)
  const backCaptured = ref(false)
  const selectedZipFile = ref(null)
  const zipInput = ref(null)

  function bindZipInput(element) {
    zipInput.value = element
  }

  const checklist = computed(() => [
    { label: '正面', value: frontStateText.value },
    { label: '背面', value: backStateText.value },
    { label: '上传', value: uploadStateText.value },
  ])
  const canUpload = computed(() => frontCaptured.value && backCaptured.value)
  const selectedZipName = computed(() => selectedZipFile.value?.name || '未选择任何文件')

  async function captureSide(side) {
    const label = side === 'front' ? '正面' : '背面'
    try {
      captureInProgress.value = true
      onCaptureStart?.({ side, label })
      log(`开始拍摄${label}`)
      const data = await fetchJson(`/api/capture/${side}`, { method: 'POST' })
      setSession(data.session_id)
      setWarning(data.used_placeholder_depth ? '当前使用的是占位 depth，不能作为正式数据。' : '')
      if (side === 'front') {
        frontCaptured.value = true
        frontStateText.value = `已拍摄 ${data.captured_at}`
      } else {
        backCaptured.value = true
        backStateText.value = `已拍摄 ${data.captured_at}`
      }
      log(`${label}拍摄完成，depth=${data.depth_is_real ? '真实' : '占位'}，PLY=${data.pointcloud_is_real ? '真实' : '占位'}`)
    } catch (error) {
      alert(`${label}拍摄失败：${error.message}`)
      log(`${label}拍摄失败：${error.message}`)
    } finally {
      captureInProgress.value = false
      onCaptureFinished?.()
    }
  }

  async function packageAndUpload() {
    try {
      uploadStateText.value = '正在打包上传'
      onUploadStarted?.({ stage: 'uploading' })
      const data = await fetchJson('/api/capture/package-upload', { method: 'POST' })
      handleUploadResponse(data)
    } catch (error) {
      alert(`打包上传失败：${error.message}`)
      log(`打包上传失败：${error.message}`)
    }
  }

  function handleZipFileChange(event) {
    selectedZipFile.value = event.target.files?.[0] || null
  }

  async function uploadZip() {
    if (!selectedZipFile.value) return
    try {
      uploadStateText.value = '正在上传 zip'
      const formData = new FormData()
      formData.append('archive', selectedZipFile.value)
      onUploadStarted?.({ stage: 'uploading' })
      const data = await fetchJson('/api/upload/archive', { method: 'POST', body: formData })
      handleUploadResponse(data)
    } catch (error) {
      alert(`上传 zip 失败：${error.message}`)
      log(`上传 zip 失败：${error.message}`)
    }
  }

  function handleUploadResponse(data) {
    uploadStateText.value = data.uploaded ? '上传成功' : '上传失败'
    setWarning(data.warning || '')
    const taskId = data.task_id || data.job_id
    if (!data.uploaded || !taskId) {
      throw new Error(data.backend_response?.error || '后端未返回 task_id')
    }
    log(`上传成功，task_id=${taskId}`)
    onUploadStarted?.({ stage: 'queued', taskId })
  }

  function markMeasurementComplete() {
    uploadStateText.value = '测量完成'
  }

  function markMeasurementFailed(error) {
    uploadStateText.value = '测量失败'
    if (error) log(`测量失败：${error.message || error}`)
  }

  function resetCaptureState() {
    frontCaptured.value = false
    backCaptured.value = false
    selectedZipFile.value = null
    frontStateText.value = '未拍摄'
    backStateText.value = '未拍摄'
    uploadStateText.value = '未上传'
    if (zipInput.value) zipInput.value.value = ''
    log('当前会话已重置')
  }

  return {
    frontStateText,
    backStateText,
    uploadStateText,
    captureInProgress,
    selectedZipFile,
    bindZipInput,
    checklist,
    canUpload,
    selectedZipName,
    captureSide,
    packageAndUpload,
    handleZipFileChange,
    uploadZip,
    markMeasurementComplete,
    markMeasurementFailed,
    resetCaptureState,
  }
}
