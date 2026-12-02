import { Edge } from "./edge.interface";
import { Vertex } from "./vertex.interface";

export class VertexImpl implements Vertex {
    private _id: number;
    private _adj: [Vertex, Edge][] = [];

    public get id(): number {
        return this._id;
    }

    public constructor(id: number) {
        this._id = id;
    }

    public addEdge(e: Edge): void {
        if (e === undefined)
            throw new Error('Undefined referente to edge.');
        this._adj.push([e.u === this ? e.v : e.u, e]);
    }

    public removeEdge(e: Edge): void {
        for (let i = 0; i < this._adj.length; i++) {
            const [v, a] = this._adj[i];
            if (a === e) {
                if (!e.directed) v.removeEdgeUnidirectionally(e);
                this._adj.splice(i, 1);
                return;
            }
        }
    }

    public removeEdgeUnidirectionally(e: Edge): void {
        for (let i = 0; i < this._adj.length; i++) {
            const [, a] = this._adj[i];
            if (a === e) {
                this._adj.splice(i, 1);
                return;
            }
        }
    }

    public removeAllEdgesIf(predicate: (e: Edge) => boolean): void {
        this._adj = this._adj.filter((t) => !predicate(t[1]));
    }

    public removeAllEdges(): void {
        const _this = this;
        for (const [t, ] of this._adj)
            t.removeAllEdgesIf(e => e.u === _this || e.v === _this);
        this._adj.length = 0;
    }

    public getAdjacencyList(): [Vertex, number, boolean, boolean][] {
        return this._adj.map(e => [e[0], e[1].weight, e[1].weighted, e[1].directed]);
    }

    public getAdjacencyEdges(): [Vertex, Edge][] {
        return this._adj.slice();
    }

    public getAdjacentVertices(): Vertex[] {
        return this._adj.map(e => e[1].v);
    }

    public getIncidentEdges(): Edge[] {
        return this._adj.map(e => e[1]);
    }
}