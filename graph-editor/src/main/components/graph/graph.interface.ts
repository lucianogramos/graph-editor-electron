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
}