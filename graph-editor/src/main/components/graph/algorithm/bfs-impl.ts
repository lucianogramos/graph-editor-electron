import { Graph } from "../graph.interface";
import { Algorithm } from "./algorithm.interface";

export class BfsAlgorithm implements Algorithm<number[]> {
    private readonly _graph: Graph;
    private _startVertexId: number;

    public constructor(graph: Graph, startVertexId: number) {
        this._graph = graph;
        this._startVertexId = startVertexId;
    }

    public run(): number[] {
        const startVertex = this._graph.getVertex(this._startVertexId);
        if (!startVertex) {
            return [];
        }

        const visited = new Set<number>();
        const queue: number[] = [];
        const visitOrder: number[] = [];

        visited.add(startVertex.id);
        queue.push(startVertex.id);

        while (queue.length > 0) {
            const currentId = queue.shift()!;
            visitOrder.push(currentId);

            const currentVertex = this._graph.getVertex(currentId);
            if (!currentVertex) continue;

            const adjacencyList = currentVertex.getAdjacencyList();

            for (const [neighbor] of adjacencyList) {
                if (!visited.has(neighbor.id)) {
                    visited.add(neighbor.id);
                    queue.push(neighbor.id);
                }
            }
        }

        return visitOrder;
    }

    public setStartVertexId(id: number) {
        this._startVertexId = id;
    }
}