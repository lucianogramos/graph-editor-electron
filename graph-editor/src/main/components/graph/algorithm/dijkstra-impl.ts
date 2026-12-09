
import type { Algorithm } from "./algorithm.interface";
import type { Graph } from "../graph.interface";
import { MinPriorityQueue, PriorityQueue } from "@datastructures-js/priority-queue";

export interface DijkstraResult {
    path: number[];
    edgeIds: number[];
    totalCost: number;
}

export class DijkstraImpl implements Algorithm<DijkstraResult> {
    constructor(
        private readonly graph: Graph,
        private sourceId: number,
        private targetId: number
    ) {}

    public run(): DijkstraResult {
        if (!this.graph.hasVertex(this.sourceId) || !this.graph.hasVertex(this.targetId))
            throw new Error("Source or target vertex does not exist.");

        if (this.sourceId === this.targetId) {
            return {
                path: [],
                edgeIds: [],
                totalCost: 0
            };
        }

        const vertices = this.graph.getVertices();

        const distances = new Array<number>(vertices.length).fill(Infinity);
        const pq: PriorityQueue<
            { id: number; cost: number; lastVertexId: number; lastEdgeId: number; }
        > = new MinPriorityQueue(e => e.cost);

        const previousVertex = new Array<number>();
        const previousEdge = new Array<number>(vertices.length);

        const adjacency = new Array<{ to: number; weight: number; edgeId: number; }[]>();

        pq.enqueue({ id: this.sourceId, cost: 0, lastVertexId: -1, lastEdgeId: -1 });
        distances[this.sourceId] = 0;

        for (const vertex of vertices) {
            adjacency[vertex.id] = vertex.getAdjacencyEdges().map(e => ({ to: e[0].id, weight: e[1].weight, edgeId: e[1].id }));
        }

        while (!pq.isEmpty()) {
            const { id, cost, lastEdgeId, lastVertexId } = pq.dequeue()!;

            if (cost > distances[id]) continue;
            previousVertex[id] = lastVertexId;
            previousEdge[id] = lastEdgeId;

            for (const { to, weight, edgeId } of adjacency[id]) {
                if (cost + weight < distances[to]) {
                    distances[to] = cost + weight;
                    pq.push({ id: to, cost: cost + weight, lastVertexId: id, lastEdgeId: edgeId });
                }
            }
        }

        // Check if target is reachable
        const totalCost = distances[this.targetId];

        if (totalCost === Infinity) {
            return {
                path: [],
                edgeIds: [],
                totalCost: Infinity
            };
        }

        const path: number[] = [];
        const edgeIds: number[] = [];
        let currentId = this.targetId;
        while (currentId !== this.sourceId) {
            path.push(currentId);
            edgeIds.push(previousEdge[currentId]);
            currentId = previousVertex[currentId];
        }

        path.push(this.sourceId);
        path.reverse();
        edgeIds.reverse();

        return {
            path,
            edgeIds,
            totalCost
        };
    }

    public setSourceId(sourceId: number): void {
        this.sourceId = sourceId;
    }

    public setTargetId(targetId: number): void {
        this.targetId = targetId;
    }
}
