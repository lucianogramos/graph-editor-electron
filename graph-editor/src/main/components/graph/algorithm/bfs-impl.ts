import { Graph } from "../graph.interface";
import { Algorithm } from "./algorithm.interface";

export interface TraversalResult {
    visitedOrder: number[];
    edgeIds: number[];
}

export class BfsImpl implements Algorithm<TraversalResult> {
    private readonly _graph: Graph;
    private _startVertexId: number;

    public constructor(graph: Graph, startVertexId: number) {
        this._graph = graph;
        this._startVertexId = startVertexId;
    }

    public run(): TraversalResult {
        const startVertex = this._graph.getVertex(this._startVertexId);
        if (!startVertex) {
            return { visitedOrder: [], edgeIds: [] };
        }

        const visited = new Set<number>();
        const queue: [number, number | null][] = [];
        const visitOrder: number[] = [];
        const edgeIds: number[] = [];

        visited.add(startVertex.id);
        queue.push([startVertex.id, null]);

        while (queue.length > 0) {
            const [currentId, edgeId] = queue.shift()!;
            visitOrder.push(currentId);
            if (edgeId !== null) edgeIds.push(edgeId);

            const currentVertex = this._graph.getVertex(currentId);
            if (!currentVertex) continue;

            for (const [neighbor, edge] of currentVertex.getAdjacencyEdges()) {
                if (!visited.has(neighbor.id)) {
                    visited.add(neighbor.id);
                    queue.push([neighbor.id, edge.id]);
                }
            }
        }

        return { visitedOrder: visitOrder, edgeIds };
    }

    public setStartVertexId(id: number) {
        this._startVertexId = id;
    }
}