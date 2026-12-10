const normalise = (text) => text.toLowerCase().replace(/[-_.]+/g, ' ')

/** Searches file names, module titles and "week N". Every typed word must match. */
export function filterMaterials(materials, modulesById, query, typeFilter) {
  const terms = normalise(query.trim()).split(/\s+/).filter(Boolean)
  return materials
    .filter((material) => {
      if (typeFilter !== 'all' && material.file_type !== typeFilter) return false
      if (!terms.length) return true
      const parentModule = modulesById.get(material.module_id)
      const haystack = normalise(`${material.file_name} ${parentModule?.title ?? ''} week ${parentModule?.week_number ?? ''}`)
      return terms.every((term) => haystack.includes(term))
    })
    .sort((a, b) => {
      const weekA = modulesById.get(a.module_id)?.week_number ?? 0
      const weekB = modulesById.get(b.module_id)?.week_number ?? 0
      return weekA - weekB || a.file_name.localeCompare(b.file_name)
    })
}

export function groupByModule(materials) {
  const groups = new Map()
  for (const material of materials) {
    if (!groups.has(material.module_id)) groups.set(material.module_id, [])
    groups.get(material.module_id).push(material)
  }
  return groups
}
