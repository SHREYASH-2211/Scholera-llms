import { File, FileText, Image as ImageIcon, Presentation, Video } from 'lucide-react'

const ICONS = { pdf: FileText, pptx: Presentation, docx: FileText, image: ImageIcon, video: Video }

export default function FileTypeIcon({ fileType, className = 'h-5 w-5' }) {
  const Icon = ICONS[fileType] ?? File
  return <Icon className={`${className} text-navy`} aria-hidden="true" />
}
