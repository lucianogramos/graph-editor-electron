import { DijkstraResult } from "./algorithm/dijkstra-impl";
import { TraversalResult } from "./algorithm/bfs-impl";
import { KruskalResult } from "./algorithm/kruskal-impl";
import { PrimResult } from "./algorithm/prim-impl";
import { Edge } from "./edge.interface";
import { Vertex } from "./vertex.interface";

export interface Graph {
    createVertex: () => number;
    removeVertex: (id: number) => boolean;
    connectVertices: (uId: number, vId: number, weight: number, weighted: boolean, directed: boolean) => number;
    disconnectVertices: (id: number) => boolean;
    getVertex: (id: number) => Vertex | undefined;
    getVertices: () => Vertex[];
    hasVertex: (id: number) => boolean;
    getEdges: () => Edge[];
    clear: () => void;
    size: () => number;
    dfs: (sourceId: number) => TraversalResult;
    bfs: (sourceId: number) => TraversalResult;
    dijkstra: (sourceId: number, targetId: number) => DijkstraResult;
    kruskal: () => KruskalResult;
    prim: (sourceId: number) => PrimResult;
}