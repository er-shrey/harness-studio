import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from '@xyflow/react'
import type { FlowEdge } from '../types'
import { confirmDelete, useStore } from '../store'
import { conditionText } from '../edges'

export default function ConditionEdge(props: EdgeProps<FlowEdge>) {
  const { id, data, selected, markerEnd, markerStart } = props
  const [path, labelX, labelY] = getBezierPath(props)
  const sim = useStore((s) => s.sim)
  const select = useStore((s) => s.select)
  const isSelected = useStore((s) => s.selection?.kind === 'edge' && s.selection.id === id)

  const active = sim.activeEdgeId === id
  const asking = sim.askingEdgeId === id
  const state = active || asking ? 'active' : sim.takenEdges.includes(id) ? 'taken' : sim.skippedEdges.includes(id) ? 'skipped' : ''
  const condition = data?.condition?.trim()
  const does = data?.label?.trim()
  const twoWay = !!data?.twoWay
  const isRef = data?.kind === 'ref' && !condition
  const when = condition ? conditionText(condition) : isRef ? 'uses' : 'always'
  const on = selected || isSelected

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        markerStart={markerStart}
        className={`flow-edge ${isRef ? 'flow-edge--ref' : ''} ${state} ${on ? 'selected' : ''}`}
      />
      {active && (
        <circle r={7} className="flow-edge__pulse">
          <animateMotion
            dur="1s"
            repeatCount="indefinite"
            path={path}
            {...(sim.reverse ? { keyPoints: '1;0', keyTimes: '0;1', calcMode: 'linear' } : {})}
          />
        </circle>
      )}
      <EdgeLabelRenderer>
        <div
          className="edge-label-wrap nodrag nopan"
          style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
        >
          <button
            className={`edge-label ${condition || does ? '' : 'edge-label--always'} ${isRef ? 'edge-label--ref' : ''} ${state} ${on ? 'selected' : ''}`}
            onClick={() => select({ kind: 'edge', id })}
            title={data?.note ?? [twoWay ? 'Two-way link' : 'One-way link', does, condition && when].filter(Boolean).join('\n')}
          >
            {does ? (
              <>
                <span className="edge-label__does">
                  {twoWay && <span className="edge-label__dir" aria-label="two-way">⇄ </span>}
                  {does}
                </span>
                {(condition || isRef) && <span className="edge-label__when">{when}</span>}
              </>
            ) : (
              <span>
                {twoWay && <span className="edge-label__dir" aria-label="two-way">⇄ </span>}
                {when}
              </span>
            )}
          </button>
          {isSelected && (
            <button className="canvas-delete" onClick={confirmDelete} title="Delete link" aria-label="Delete link">
              ✕
            </button>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  )
}
