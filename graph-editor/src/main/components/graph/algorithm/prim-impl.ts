import { Graph } from "../graph.interface";
import { Algorithm } from "./algorithm.interface";

export interface PrimEdgeResult {
    edgeId: number;
    u: number;
    v: number;
    weight: number;
}

export interface PrimResult {
    visitedOrder: number[];
    mstEdges: PrimEdgeResult[];
    totalWeight: number;
}

export class PrimImpl implements Algorithm<PrimResult> {
    private readonly _graph: Graph;
    private _startVertexId: number;

    public constructor(graph: Graph, startVertexId: number) {
        this._graph = graph;
        this._startVertexId = startVertexId;
    }

    public run(): PrimResult {
        const startVertex = this._graph.getVertex(this._startVertexId);
        if (!startVertex) {
            return { visitedOrder: [], mstEdges: [], totalWeight: 0 };
        }

        const visited = new Set<number>([startVertex.id]);
        const visitedOrder: number[] = [startVertex.id];
        const mstEdges: PrimEdgeResult[] = [];
        let totalWeight = 0;

        const candidateEdges: PrimEdgeResult[] = [];

        const pushEdgesFrom = (vertexId: number) => {
            const vertex = this._graph.getVertex(vertexId);
            if (!vertex) return;

            for (const [neighbor, edge] of vertex.getAdjacencyEdges()) {
                if (!visited.has(neighbor.id)) {
                    candidateEdges.push({
                        edgeId: edge.id,
                        u: vertexId,
                        v: neighbor.id,
                        weight: edge.weight
                    });
                }
            }
        };

        pushEdgesFrom(startVertex.id);

        while (candidateEdges.length > 0 && visited.size < this._graph.size()) {
            candidateEdges.sort((a, b) => a.weight - b.weight || a.v - b.v);
            const lightestEdge = candidateEdges.shift()!;

            if (visited.has(lightestEdge.v)) {
                continue;
            }

            visited.add(lightestEdge.v);
            visitedOrder.push(lightestEdge.v);
            mstEdges.push(lightestEdge);
            totalWeight += lightestEdge.weight;

            pushEdgesFrom(lightestEdge.v);
        }

        return {
            visitedOrder,
            mstEdges,
            totalWeight
        };
    }
    
    public setStartVertexId(id: number) {
        this._startVertexId = id;
    }
}