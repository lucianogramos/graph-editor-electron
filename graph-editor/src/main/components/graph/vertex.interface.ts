import { Edge } from "./edge.interface";

export interface Vertex {
    readonly id: number;
    label: string;
    addEdge: (e: Edge) => void;
    removeEdge: (e: Edge) => void;
    removeAllEdges: () => void;
    removeEdgeUnidirectionally: (e: Edge) => void;
    removeAllEdgesIf: (predicate: (e: Edge) => boolean) => void;
    getAdjacencyList: () => [Vertex, number, boolean, boolean][];
    getAdjacentVertices: () => Vertex[];
    getIncidentEdges: () => Edge[];
    setLabel: (label: string) => void;
}