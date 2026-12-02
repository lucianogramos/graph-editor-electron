
import type { Algorithm } from "./algorithm.interface";
import type { Graph } from "../graph.interface";
import type { Edge } from "../edge.interface";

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
        const vertices = this.graph.getVertices();

        const distances = new Map<number, number>();
        const previous = new Map<number, number | null>();
        const previousEdge = new Map<number, number>();
        const visited = new Set<number>();

        const adjacency = new Map<
            number,
            { to: number; weight: number; edgeId: number }[]
        >();

        // Initialize vertices
        for (const vertex of vertices) {
            distances.set(vertex.id, Infinity);
            previous.set(vertex.id, null);
            adjacency.set(vertex.id, []);
        }

        if (
            !adjacency.has(this.sourceId) ||
            !adjacency.has(this.targetId)
        ) {
            throw new Error("Source or target vertex does not exist.");
        }

        // Collect edges without duplicates
        const edges = new Set<Edge>();

        for (const vertex of vertices) {
            for (const edge of vertex.getIncidentEdges()) {
                edges.add(edge);
            }
        }

        // Build adjacency lists
        for (const edge of edges) {
            const weight = edge.weighted ? edge.weight : 1;

            if (!Number.isFinite(weight) || weight < 0) {
                throw new Error(
                    "Dijkstra requires non-negative finite weights."
                );
            }

            const uId = edge.u.id;
            const vId = edge.v.id;

            if (!adjacency.has(uId) || !adjacency.has(vId)) {
                throw new Error("Edge references an unknown vertex.");
            }

            adjacency.get(uId)!.push({ to: vId, weight, edgeId: edge.id });

            if (!edge.directed) {
                adjacency.get(vId)!.push({ to: uId, weight, edgeId: edge.id });
            }
        }

        distances.set(this.sourceId, 0);

        // Find shortest path
        while (visited.size < vertices.length) {
            let currentId: number | null = null;
            let minDistance = Infinity;

            for (const [id, distance] of distances) {
                if (!visited.has(id) && distance < minDistance) {
                    minDistance = distance;
                    currentId = id;
                }
            }

            if (currentId === null) {
                break;
            }

            visited.add(currentId);

            // Stop when target is reached
            if (currentId === this.targetId) {
                break;
            }

            // Relax adjacent edges
            for (const { to, weight, edgeId } of adjacency.get(currentId)!) {
                if (visited.has(to)) {
                    continue;
                }

                const newDistance = minDistance + weight;

                if (newDistance < distances.get(to)!) {
                    distances.set(to, newDistance);
                    previous.set(to, currentId);
                    previousEdge.set(to, edgeId);
                }
            }
        }

        // Check if target is reachable
        const totalCost = distances.get(this.targetId)!;

        if (totalCost === Infinity) {
            return {
                path: [],
                edgeIds: [],
                totalCost: Infinity
            };
        }

        // Reconstruct shortest path
        const path: number[] = [];
        const edgeIds: number[] = [];
        let currentId: number | null = this.targetId;

        while (currentId !== null) {
            path.unshift(currentId);
            const edgeId = previousEdge.get(currentId);
            if (edgeId !== undefined) edgeIds.unshift(edgeId);
            currentId = previous.get(currentId) ?? null;
        }

        return {
            path,
            edgeIds,
            totalCost
        };
    };

    public setSourceId(sourceId: number): void {
        this.sourceId = sourceId;
    }

    public setTargetId(targetId: number): void {
        this.targetId = targetId;
    }
}
