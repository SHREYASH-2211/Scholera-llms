import { useCallback, useState } from 'react'

export default function useExpandedModules() {
  const [expandedIds, setExpandedIds] = useState(() => new Set())

  const toggle = useCallback((moduleId) => {
    setExpandedIds((current) => {
      const next = new Set(current)
      if (next.has(moduleId)) next.delete(moduleId)
      else next.add(moduleId)
      return next
    })
  }, [])

  const expand = useCallback((moduleId) => {
    setExpandedIds((current) => new Set(current).add(moduleId))
  }, [])

  const expandAll = useCallback((moduleIds) => setExpandedIds(new Set(moduleIds)), [])
  const collapseAll = useCallback(() => setExpandedIds(new Set()), [])

  return { expandedIds, toggle, expand, expandAll, collapseAll }
}
