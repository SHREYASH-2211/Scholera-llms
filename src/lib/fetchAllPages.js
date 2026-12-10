export async function fetchAllPages(queryForPage, pageSize = 1000) {
  const rows = []
  let offset = 0
  let totalCount = null

  while (totalCount === null || offset < totalCount) {
    const { data, error, count } = await queryForPage(offset, offset + pageSize - 1)
    if (error) throw error
    const page = data ?? []
    totalCount = count ?? offset + page.length
    rows.push(...page)
    if (!page.length) break
    offset += page.length
  }
  return rows
}
