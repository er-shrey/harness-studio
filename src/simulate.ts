import { useStore } from './store'
import { modelOf } from './models'

/** Dry-run the flow on the canvas: walk from the start skills, pausing on each condition. */

let runToken = 0
let pendingAnswer: ((yes: boolean) => void) | null = null

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function answerCondition(yes: boolean) {
  const resolve = pendingAnswer
  pendingAnswer = null
  resolve?.(yes)
}

export function stopSimulation() {
  runToken++
  answerCondition(false)
  useStore.getState().resetSim()
}

export async function runSimulation(startId?: string) {
  const token = ++runToken
  const live = () => token === runToken
  const { nodes, edges, setSim, resetSim } = useStore.getState()
  resetSim()
  const sim = () => useStore.getState().sim
  const log = (line: string) => setSim({ log: [...sim().log, line] })
  const name = (id: string) => nodes.find((n) => n.id === id)?.data.name ?? id
  const model = (id: string) => {
    const n = nodes.find((x) => x.id === id)
    return n ? modelOf(n.data).label : ''
  }

  const starts = startId
    ? [startId]
    : nodes.filter((n) => !edges.some((e) => e.target === n.id)).map((n) => n.id)
  if (!starts.length) {
    setSim({ status: 'done', log: ['Every skill has an incoming link, so there is no start. Select a skill and run from it.'] })
    return
  }

  setSim({ status: 'running' })
  const queue = [...starts]
  const visited = new Set<string>()

  while (queue.length && live()) {
    const id = queue.shift()!
    if (visited.has(id)) {
      log(`↺ ${name(id)} already ran; not looping again in the dry run`)
      continue
    }
    visited.add(id)
    setSim({ activeNodeId: id, activeEdgeId: null, visitedNodes: [...visited] })
    log(`▶ ${name(id)} · ${model(id)}`)
    await sleep(900)

    // Outgoing links, plus two-way links walked back from their target.
    const outs = edges.flatMap((e) =>
      e.source === id
        ? [{ e, to: e.target, reverse: false }]
        : e.target === id && e.data?.twoWay
          ? [{ e, to: e.source, reverse: true }]
          : [],
    )
    for (const { e, to, reverse } of outs) {
      if (!live()) return
      // A skill that already ran isn't run again in the dry run, so don't ask about the way back to it.
      if (visited.has(to)) {
        if (!reverse) log(`  ↺ ${name(to)} already ran; not looping again in the dry run`)
        continue
      }
      const condition = e.data?.condition?.trim()
      const does = e.data?.label?.trim()
      let pass = true
      if (condition && sim().mode === 'ask') {
        setSim({ askingEdgeId: e.id, reverse })
        pass = await new Promise<boolean>((resolve) => (pendingAnswer = resolve))
        if (!live()) return
        setSim({ askingEdgeId: null })
      }
      if (!pass) {
        setSim({ skippedEdges: [...sim().skippedEdges, e.id] })
        log(`  ✗ skipped ${name(to)}: “${condition}” did not hold`)
        continue
      }
      log(`  ✓ ${condition ? `“${condition}”` : 'always'} ${reverse ? '↩' : '→'} ${name(to)}${does ? ` (${does})` : ''}`)
      setSim({ activeEdgeId: e.id, reverse })
      await sleep(1100)
      setSim({ takenEdges: [...sim().takenEdges, e.id], activeEdgeId: null, reverse: false })
      queue.push(to)
    }
  }

  if (live()) {
    setSim({ status: 'done', activeNodeId: null, activeEdgeId: null })
    log('■ Flow finished')
  }
}
