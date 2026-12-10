import MaterialRow from './MaterialRow'

export default function MaterialList({ materials, modulesById, showModule = false, canManage = false, actions, label }) {
  return (
    <ul aria-label={label} className="divide-y-0 rounded border border-line bg-white">
      {materials.map((material) => (
        <MaterialRow
          key={material.id}
          material={material}
          parentModule={modulesById?.get(material.module_id)}
          showModule={showModule}
          canManage={canManage}
          isDownloading={actions.downloadingId === material.id}
          onPreview={actions.openPreview}
          onDownload={actions.downloadMaterial}
          onRemove={actions.onRemove}
          onShowInModule={actions.onShowInModule}
        />
      ))}
    </ul>
  )
}
