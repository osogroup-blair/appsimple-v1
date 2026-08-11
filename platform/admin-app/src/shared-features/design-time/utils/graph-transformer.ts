import dagre from 'dagre';
import type { Node, Edge } from 'reactflow';
import { MarkerType } from 'reactflow';
import type {
  BlueprintV3,
  FlowItem,
  BusinessObject,
  StateModel,
} from '../types/blueprint-v3';

// ═══════════════════════════════════════════════════════════════
// Dagre Auto-Layout Engine
// ═══════════════════════════════════════════════════════════════

interface LayoutOptions {
  direction?: 'TB' | 'LR';
  nodeWidth?: number;
  nodeHeight?: number;
  rankSep?: number;
  nodeSep?: number;
}

function applyDagreLayout(
  nodes: Node[],
  edges: Edge[],
  options: LayoutOptions = {}
): Node[] {
  const {
    direction = 'LR',
    nodeWidth = 240,
    nodeHeight = 100,
    rankSep = 80,
    nodeSep = 50,
  } = options;

  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: direction, ranksep: rankSep, nodesep: nodeSep });

  nodes.forEach((node) => {
    g.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });

  edges.forEach((edge) => {
    g.setEdge(edge.source, edge.target);
  });

  dagre.layout(g);

  return nodes.map((node) => {
    const dagreNode = g.node(node.id);
    return {
      ...node,
      position: {
        x: dagreNode.x - nodeWidth / 2,
        y: dagreNode.y - nodeHeight / 2,
      },
    };
  });
}

/** Merge persisted positions on top of auto-layout positions */
function applyPersistedPositions(
  nodes: Node[],
  savedPositions: Record<string, { x: number; y: number }>
): Node[] {
  if (!savedPositions || Object.keys(savedPositions).length === 0) return nodes;
  return nodes.map((node) => {
    const saved = savedPositions[node.id];
    return saved ? { ...node, position: saved } : node;
  });
}

// ═══════════════════════════════════════════════════════════════
// Flow Graph Transformer
// ═══════════════════════════════════════════════════════════════

/** Resolve an actor label from its source_type and ref */
function resolveActorLabel(
  bp: BlueprintV3,
  actorType: string,
  actorRef: string
): string {
  if (actorType === 'User') {
    const ug = bp.user_groups.find((u) => u.user_group_id === actorRef);
    return ug?.name || actorRef;
  }
  if (actorType === 'Agent') {
    const agent = bp.requirements.agents.find((a) => a.capability_id === actorRef);
    return agent?.name || actorRef;
  }
  if (actorType === 'Workflow') {
    const wf = bp.requirements.workflows.find((w) => w.capability_id === actorRef);
    return wf?.name || actorRef;
  }
  // System / Foundation
  const allCaps = [
    ...bp.requirements.experiences,
    ...bp.requirements.agents,
    ...bp.requirements.workflows,
    ...bp.requirements.integrations,
    ...bp.requirements.foundations,
  ];
  const cap = allCaps.find((c) => c.capability_id === actorRef);
  return cap?.name || actorRef;
}

function actorNodeType(actorType: string): string {
  switch (actorType) {
    case 'User': return 'flow_actor_user';
    case 'Agent': return 'flow_actor_agent';
    case 'Workflow': return 'flow_actor_workflow';
    default: return 'flow_actor_system';
  }
}

export function transformFlowGraph(
  bp: BlueprintV3,
  savedPositions?: Record<string, { x: number; y: number }>
): { nodes: Node[]; edges: Edge[] } {
  const nodeMap = new Map<string, Node>();
  const edges: Edge[] = [];

  // Build actor nodes from flow items' sources/destinations
  bp.flow_items.forEach((fi: FlowItem) => {
    // Source actor
    const srcId = `actor_${fi.source_type}_${fi.source_ref}`;
    if (!nodeMap.has(srcId)) {
      nodeMap.set(srcId, {
        id: srcId,
        type: actorNodeType(fi.source_type),
        position: { x: 0, y: 0 },
        data: {
          label: resolveActorLabel(bp, fi.source_type, fi.source_ref),
          actorType: fi.source_type,
          refId: fi.source_ref,
        },
      });
    }

    // Destination actor
    const dstId = `actor_${fi.destination_type}_${fi.destination_ref}`;
    if (!nodeMap.has(dstId)) {
      nodeMap.set(dstId, {
        id: dstId,
        type: actorNodeType(fi.destination_type),
        position: { x: 0, y: 0 },
        data: {
          label: resolveActorLabel(bp, fi.destination_type, fi.destination_ref),
          actorType: fi.destination_type,
          refId: fi.destination_ref,
        },
      });
    }

    // Flow item as a connector node
    const fiNodeId = `fi_${fi.flow_item_id}`;
    nodeMap.set(fiNodeId, {
      id: fiNodeId,
      type: 'flow_item_node',
      position: { x: 0, y: 0 },
      data: {
        label: fi.name,
        flowItemType: fi.flow_item_type,
        entityId: fi.flow_item_id,
        objectCount: fi.business_object_refs.length,
      },
    });

    // Source → FlowItem edge
    edges.push({
      id: `e_${srcId}_${fiNodeId}`,
      source: srcId,
      target: fiNodeId,
      type: 'smoothstep',
      animated: true,
      style: { stroke: '#818cf8', strokeWidth: 2 },
    });

    // FlowItem → Destination edge
    edges.push({
      id: `e_${fiNodeId}_${dstId}`,
      source: fiNodeId,
      target: dstId,
      type: 'smoothstep',
      animated: true,
      style: { stroke: '#818cf8', strokeWidth: 2 },
    });
  });

  let nodes = Array.from(nodeMap.values());
  nodes = applyDagreLayout(nodes, edges, {
    direction: 'LR',
    nodeWidth: 260,
    nodeHeight: 80,
    rankSep: 100,
    nodeSep: 60,
  });

  if (savedPositions) {
    nodes = applyPersistedPositions(nodes, savedPositions);
  }

  return { nodes, edges };
}

// ═══════════════════════════════════════════════════════════════
// State Machine Graph Transformer
// ═══════════════════════════════════════════════════════════════

function stateNodeType(stateType: string): string {
  switch (stateType) {
    case 'Open': return 'state_open';
    case 'Closed': return 'state_closed';
    case 'Transient': return 'state_transient';
    case 'Terminal': return 'state_terminal';
    default: return 'state_open';
  }
}

export function transformStateGraph(
  model: StateModel,
  savedPositions?: Record<string, { x: number; y: number }>
): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = model.states.map((state) => ({
    id: state.state_id,
    type: stateNodeType(state.type),
    position: { x: 0, y: 0 },
    data: {
      label: state.name,
      stateType: state.type,
      entityId: state.state_id,
    },
  }));

  const edges: Edge[] = model.transitions.map((tr) => ({
    id: tr.transition_id,
    source: tr.from_state_ref,
    target: tr.to_state_ref,
    type: 'smoothstep',
    animated: true,
    label: tr.trigger,
    labelStyle: { fontSize: 10, fontWeight: 600, fill: '#a5b4fc' },
    labelBgStyle: { fill: '#1e1b4b', fillOpacity: 0.9 },
    labelBgPadding: [6, 4] as [number, number],
    labelBgBorderRadius: 4,
    style: { stroke: '#6366f1', strokeWidth: 2 },
    markerEnd: { type: MarkerType.ArrowClosed, color: '#6366f1' },
  }));

  const layouted = applyDagreLayout(nodes, edges, {
    direction: 'TB',
    nodeWidth: 180,
    nodeHeight: 70,
    rankSep: 100,
    nodeSep: 80,
  });

  return {
    nodes: savedPositions
      ? applyPersistedPositions(layouted, savedPositions)
      : layouted,
    edges,
  };
}

// ═══════════════════════════════════════════════════════════════
// Entity Relationship Graph Transformer
// ═══════════════════════════════════════════════════════════════

function erObjectColor(objectType: string): string {
  switch (objectType) {
    case 'Master': return '#6366f1';
    case 'Transactional': return '#f59e0b';
    case 'Reference': return '#64748b';
    case 'Analytical': return '#10b981';
    default: return '#6366f1';
  }
}

function relationshipStyle(relType: string): Partial<Edge> {
  switch (relType) {
    case 'has_many':
      return {
        style: { stroke: '#818cf8', strokeWidth: 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#818cf8' },
      };
    case 'belongs_to':
      return {
        style: { stroke: '#a78bfa', strokeWidth: 2, strokeDasharray: '6 3' },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#a78bfa' },
      };
    case 'generates':
      return {
        style: { stroke: '#34d399', strokeWidth: 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#34d399' },
      };
    case 'references':
      return {
        style: { stroke: '#fbbf24', strokeWidth: 1.5, strokeDasharray: '4 4' },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#fbbf24' },
      };
    case 'updates':
      return {
        style: { stroke: '#f87171', strokeWidth: 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#f87171' },
      };
    default:
      return {
        style: { stroke: '#64748b', strokeWidth: 1.5 },
      };
  }
}

export function transformERGraph(
  objects: BusinessObject[],
  savedPositions?: Record<string, { x: number; y: number }>
): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = objects.map((obj) => ({
    id: obj.object_id,
    type: 'entity_object',
    position: { x: 0, y: 0 },
    data: {
      label: obj.name,
      objectType: obj.object_type,
      color: erObjectColor(obj.object_type),
      attributeCount: obj.attributes.length,
      relationshipCount: obj.relationships.length,
      entityId: obj.object_id,
      description: obj.description,
      systemOfRecord: obj.system_of_record,
    },
  }));

  const edges: Edge[] = [];
  objects.forEach((obj) => {
    obj.relationships.forEach((rel) => {
      // Only create edge if target node exists
      if (objects.some((o) => o.object_id === rel.target_object_ref)) {
        edges.push({
          id: rel.relationship_id,
          source: obj.object_id,
          target: rel.target_object_ref,
          type: 'smoothstep',
          label: rel.relationship_type.replace('_', ' '),
          labelStyle: { fontSize: 9, fontWeight: 600, fill: '#94a3b8' },
          labelBgStyle: { fill: '#1e1b4b', fillOpacity: 0.85 },
          labelBgPadding: [5, 3] as [number, number],
          labelBgBorderRadius: 3,
          ...relationshipStyle(rel.relationship_type),
        });
      }
    });
  });

  const layouted = applyDagreLayout(nodes, edges, {
    direction: 'TB',
    nodeWidth: 260,
    nodeHeight: 120,
    rankSep: 80,
    nodeSep: 60,
  });

  return {
    nodes: savedPositions
      ? applyPersistedPositions(layouted, savedPositions)
      : layouted,
    edges,
  };
}
