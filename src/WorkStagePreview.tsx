export default function WorkStagePreview({ stages }: {
  stages: { id: string; position: number; name: string }[];
}) {
  return <div className="work-stage-preview">
    <h3>Etapas a guardar</h3>
    {!stages.length && <p>Este tipo não tem etapas configuradas.</p>}
    {[...stages].sort((a, b) => a.position - b.position).map(stage =>
      <div key={stage.id}>
        <span>{String(stage.position).padStart(2, "0")}</span>
        <b>{stage.name}</b>
      </div>
    )}
  </div>;
}
