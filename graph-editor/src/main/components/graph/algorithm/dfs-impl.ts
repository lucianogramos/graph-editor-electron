import { Graph } from "../graph.interface";
import { Algorithm } from "./algorithm.interface";
import { TraversalResult } from "./bfs-impl";

export class DfsImpl implements Algorithm<TraversalResult> {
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
        const stack: [number, number | null][] = [[startVertex.id, null]];
        const visitOrder: number[] = [];
        const edgeIds: number[] = [];

        while (stack.length > 0) {
            const [currentId, edgeId] = stack.pop()!;

            if (visited.has(currentId)) {
                continue;
            }

            visited.add(currentId);
            visitOrder.push(currentId);
            if (edgeId !== null) edgeIds.push(edgeId);

            const currentVertex = this._graph.getVertex(currentId);
            if (!currentVertex) continue;

            const neighbors = currentVertex
                .getAdjacencyEdges()
                .map(([neighbor, edge]) => [neighbor.id, edge.id] as [number, number])
                .reverse();

            for (const [neighbor, traversedEdgeId] of neighbors) {
                if (!visited.has(neighbor)) {
                    stack.push([neighbor, traversedEdgeId]);
                }
            }
        }

        return { visitedOrder: visitOrder, edgeIds };
    }

    public setStartVertexId(id: number) {
        this._startVertexId = id;
    }
}