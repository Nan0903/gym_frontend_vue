import { computed, ref } from 'vue'
import { fetchJson } from '../utils/client'

const resultConfig = {
  arm: {
    title: '手臂',
    empty: '暂无手臂测量结果',
    missing: '未采集到手臂有效数据，请确认手臂完整入镜后重新拍摄。',
    rows: [
      { label: '左臂', source: 'left_arc', unit: 'm', fallbackSource: 'left_arm_total_visible_arc_length_mm', fallbackUnit: 'mm' },
      { label: '右臂', source: 'right_arc', unit: 'm', fallbackSource: 'right_arm_total_visible_arc_length_mm', fallbackUnit: 'mm' },
    ],
  },
  shoulder: {
    title: '肩宽',
    empty: '暂无肩宽测量结果',
    missing: '未采集到肩部有效数据，请确认上半身和肩部完整入镜后重新拍摄。',
    rows: [{ label: '均值', source: 'shoulder_width', unit: 'm', fallbackSource: 'shoulder_width_mean_mm', fallbackUnit: 'mm' }],
  },
  leg: {
    title: '大腿',
    empty: '暂无大腿测量结果',
    missing: '未采集到大腿有效数据，请确认腿部完整入镜后重新拍摄。',
    rows: [
      { label: '左腿', source: 'left_arc', unit: 'm', fallbackSource: 'left_thigh_total_visible_arc_length_mm', fallbackUnit: 'mm' },
      { label: '右腿', source: 'right_arc', unit: 'm', fallbackSource: 'right_thigh_total_visible_arc_length_mm', fallbackUnit: 'mm' },
    ],
  },
  waist: {
    title: '腰围',
    empty: '暂无腰围测量结果',
    missing: '未采集到腰围有效数据，请确认腰部完整入镜后重新拍摄。',
    rows: [{ label: '总长', source: 'waist_arc', unit: 'm', fallbackSource: 'waist_total_visible_arc_length_mm', fallbackUnit: 'mm' }],
  },
}

export function useMeasurementResults({ onComplete, onFailed }) {
  const jobStateText = ref('等待上传')
  const jobStatus = ref('idle')
  const jobErrorText = ref('')
  const jobRawErrorText = ref('')
  const resultsSummary = ref({})

  const renderedResults = computed(() =>
    Object.entries(resultConfig).map(([key, config]) => {
      const source = resultsSummary.value?.[key] || {}
      const rows = config.rows
        .map((rowConfig) => {
          const primary = formatMeasurement(source[rowConfig.source], rowConfig.unit)
          const formatted = primary || formatMeasurement(source[rowConfig.fallbackSource], rowConfig.fallbackUnit)
          return formatted ? { label: rowConfig.label, ...formatted } : null
        })
        .filter(Boolean)
      const partError = extractPartError(source)
      const errorText = partError
        ? normalizeMeasurementError(partError, key)
        : !rows.length && isFailed.value
          ? failedFallbackText(key)
          : ''
      return { key, title: config.title, empty: errorText || config.empty, rows, errorText }
    }),
  )
  const hasRenderedResults = computed(() => renderedResults.value.some((item) => item.rows.length > 0))
  const isProcessing = computed(() => ['pending', 'running', 'processing'].some((status) => jobStatus.value.includes(status)))
  const isComplete = computed(() => ['success', 'succeeded'].includes(jobStatus.value))
  const isFailed = computed(() => ['fail', 'failed', 'cancel'].includes(jobStatus.value))
  const processingProgress = computed(() => {
    if (isComplete.value || isFailed.value) return 100
    if (jobStatus.value === 'uploading') return 68
    if (isProcessing.value) return 68
    if (jobStatus.value === 'uploaded') return 68
    return 0
  })
  const processingMessage = computed(() => {
    if (jobStatus.value === 'uploading') return '正在上传采集数据，即将创建后端测量任务。'
    if (isComplete.value) return '处理完成，正在整理测量结果。'
    if (isFailed.value) return normalizeMeasurementError(jobErrorText.value) || '处理失败，请查看结果卡片中的原因。'
    if (isProcessing.value) return '后端正在处理数据，请稍等。'
    if (jobStatus.value === 'uploaded') return '数据已上传，等待后端任务开始。'
    return '等待上传后开始处理。'
  })
  const processingSteps = computed(() => [
    { label: '数据上传', state: stepState(1), detail: '采集包已发送到后端' },
    { label: '任务排队', state: stepState(2), detail: '等待或正在创建测量任务' },
    { label: '围度分析', state: stepState(3), detail: '手臂、肩宽、大腿、腰围' },
    { label: '结果生成', state: stepState(4), detail: '整理厘米单位结果' },
  ])

  function formatMeasurement(value, unit = 'm') {
    const number = Number(value)
    if (!Number.isFinite(number)) return null
    const centimeterValue = unit === 'mm' ? number / 10 : number * 100
    return {
      centimeter: `${centimeterValue.toFixed(1)} cm`,
    }
  }

  function extractPartError(source) {
    if (!source || typeof source !== 'object') return ''
    return source.error || source.error_message || source.message || source.reason || ''
  }

  function normalizeMeasurementError(message, partKey = '') {
    const text = String(message || '').trim()
    if (!text) return ''
    const config = resultConfig[partKey]
    if (/script failed with return code/i.test(text) || /return code 1/i.test(text)) {
      if (config?.missing) return config.missing
      if (/arm/i.test(text)) return resultConfig.arm.missing
      if (/shoulder/i.test(text)) return resultConfig.shoulder.missing
      if (/leg|thigh/i.test(text)) return resultConfig.leg.missing
      if (/waist/i.test(text)) return resultConfig.waist.missing
      return '未采集到有效人体数据，请确认人体完整入镜后重新拍摄。'
    }
    if (/no person|person not found|no human|no body/i.test(text)) {
      return config?.missing || '未采集到有效人体数据，请确认人体完整入镜后重新拍摄。'
    }
    return text
  }

  function inferErrorPartKey(message) {
    const text = String(message || '')
    if (/arm/i.test(text)) return 'arm'
    if (/shoulder/i.test(text)) return 'shoulder'
    if (/leg|thigh/i.test(text)) return 'leg'
    if (/waist/i.test(text)) return 'waist'
    return ''
  }

  function failedFallbackText(partKey) {
    const config = resultConfig[partKey]
    const inferredPartKey = inferErrorPartKey(jobRawErrorText.value)
    if (inferredPartKey) {
      if (inferredPartKey === partKey) return normalizeMeasurementError(jobRawErrorText.value, partKey)
      return `${config.title}未生成结果，后端未返回该部位的独立失败原因。`
    }
    return normalizeMeasurementError(jobRawErrorText.value || jobErrorText.value, partKey)
  }

  function setJobState(job, fallbackStatus = 'running') {
    const status = String(job?.status || fallbackStatus)
    const rawError = job?.error || job?.detail || job?.message || ''
    jobStatus.value = status
    const taskId = job?.task_id || job?.job_id
    jobStateText.value = taskId ? `${status} / ${taskId}` : status
    jobRawErrorText.value = rawError
    jobErrorText.value = normalizeMeasurementError(rawError)
    if (job?.measurements) {
      resultsSummary.value = job.measurements
    } else if (job?.summary_mm) {
      resultsSummary.value = job.summary_mm
    }
  }

  function stepState(stepIndex) {
    const progress = processingProgress.value
    if (isFailed.value) {
      if (stepIndex === 4) return '失败'
      return progress >= stepIndex * 25 ? '已完成' : '未处理'
    }
    if (progress >= stepIndex * 25) return '已完成'
    if (progress >= (stepIndex - 1) * 25) return '处理中'
    return '等待中'
  }

  function markUploaded(taskId) {
    jobStatus.value = 'processing'
    jobStateText.value = taskId ? `processing / ${taskId}` : 'processing'
    jobErrorText.value = ''
  }

  function markUploading() {
    jobStatus.value = 'uploading'
    jobStateText.value = 'processing'
    jobErrorText.value = ''
  }

  async function pollJob(taskId) {
    markUploaded(taskId)
    try {
      while (true) {
        const task = await fetchJson(`/api/tasks/${taskId}`)
        setJobState({ ...task, task_id: taskId })
        if (task.status === 'success' || task.status === 'succeeded') {
          resultsSummary.value = task.measurements || task.summary_mm || {}
          onComplete?.()
          return
        }
        if (task.status === 'fail' || task.status === 'failed' || task.status === 'cancel') {
          const error = new Error(task.error || task.detail || '后端测量失败')
          if (task.measurements) {
            resultsSummary.value = task.measurements
          } else if (task.summary_mm) {
            resultsSummary.value = task.summary_mm
          }
          onFailed?.(error)
          return
        }
        await new Promise((resolve) => window.setTimeout(resolve, 2000))
      }
    } catch (error) {
      onFailed?.(error)
    }
  }

  function resetResults() {
    jobStateText.value = '等待上传'
    jobStatus.value = 'idle'
    jobErrorText.value = ''
    jobRawErrorText.value = ''
    resultsSummary.value = {}
  }

  return {
    jobStateText,
    jobStatus,
    jobErrorText,
    jobRawErrorText,
    renderedResults,
    hasRenderedResults,
    processingProgress,
    processingMessage,
    processingSteps,
    isProcessing,
    isComplete,
    isFailed,
    pollJob,
    resetResults,
    markUploading,
    markUploaded,
  }
}
