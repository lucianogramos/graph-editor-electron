import { Graph } from "../graph.interface";
import { Algorithm } from "./algorithm.interface";

export class DfsAlgorithm implements Algorithm<number[]> {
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
        const stack: number[] = [startVertex.id];
        const visitOrder: number[] = [];

        while (stack.length > 0) {
            const currentId = stack.pop()!;

            if (visited.has(currentId)) {
                continue;
            }

            visited.add(currentId);
            visitOrder.push(currentId);

            const currentVertex = this._graph.getVertex(currentId);
            if (!currentVertex) continue;

            const neighbors = currentVertex
                .getAdjacencyList()
                .map(([neighbor]) => neighbor.id)
                .reverse();

            for (const neighbor of neighbors) {
                if (!visited.has(neighbor)) {
                    stack.push(neighbor);
                }
            }
        }

        return visitOrder;
    }

    public setStartVertexId(id: number) {
        this._startVertexId = id;
    }
}