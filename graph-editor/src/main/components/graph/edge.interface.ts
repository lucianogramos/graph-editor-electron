import { Vertex } from "./vertex.interface";

export interface Edge {
    readonly id: number;
    readonly u: Vertex;
    readonly v: Vertex;
    readonly weighted: boolean;
    readonly directed: boolean;
    weight: number;
    setWeight: (weight: number) => void;
}