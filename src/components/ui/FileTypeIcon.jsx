import { File, FileText, Image as ImageIcon, Presentation, Video } from 'lucide-react'

const ICONS = { pdf: FileText, pptx: Presentation, docx: FileText, image: ImageIcon, video: Video }

const TYPE_STYLES = {
  pdf: 'border-line bg-danger-bg text-danger',
  pptx: 'border-line bg-warning-bg text-warning',
  docx: 'border-navy-200 bg-navy-50 text-navy',
  image: 'border-line bg-success-bg text-success',
  video: 'border-line bg-surface text-ink',
}

export default function FileTypeIcon({ fileType, className = 'h-4 w-4', framed = false }) {
  const Icon = ICONS[fileType] ?? File
  if (!framed) return <Icon className={`${className} text-navy`} aria-hidden="true" />
  const style = TYPE_STYLES[fileType] ?? 'border-line bg-surface text-navy'
  return (
    <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border ${style}`} aria-hidden="true">
      <Icon className={className} />
    </span>
  )
}
