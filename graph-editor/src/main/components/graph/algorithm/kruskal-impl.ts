import { Graph } from "../graph.interface";
import { Vertex } from "../vertex.interface";
import { Algorithm } from "./algorithm.interface";

export interface KruskalResult {
    edges: [number, number, number][];
    cost: number;
}

export class KruskalImpl implements Algorithm<KruskalResult> {
    private _parent: Vertex[] = [];
    private _size: number[] = [];

    private _edges: [number, Vertex, Vertex, number][] = [];

    public constructor(private _graph: Graph) {}

    public run(): KruskalResult {
        this.init();

        const edges: [number, number, number][] = [];
        const n = this._graph.getVertices().length;
        let totalCost = 0;

        for (const e of this._edges) {
            const a = e[1];
            const b = e[2];
            if (this.union(a.id, b.id)) {
                totalCost += e[3];
                edges.push([e[0], e[1].id, e[2].id]);
                if (edges.length === n - 1) break;
            }
        }

        return {
            edges: edges, cost: totalCost
        };
    }

    private init(): void {
        for (const v of this._graph.getVertices()) {
            this.makeSet(v);
        }

        this._edges.length = 0;

        for (const e of this._graph.getEdges()) {
            if (e.directed) continue;
            const weight = e.weighted ? e.weight : 1;
            this._edges.push([e.id, e.u, e.v, weight]);
        }

        this._edges.sort((a, b) => a[3] - b[3]);
    }

    private makeSet(v: Vertex) {
        this._parent[v.id] = v;
        this._size[v.id] = 1;
    }

    private find(u: number): Vertex {
        return this._parent[u] = u === this._parent[u].id ? this._parent[u] : this.find(this._parent[u].id);
    }

    private union(a: number, b: number): boolean {
        let u = this.find(a);
        let v = this.find(b);
        if (u.id === v.id) return false;

        if (this._size[u.id] < this._size[v.id]) {
            const t = u;
            u = v;
            v = t;
        }

        this._parent[v.id] = u;
        this._size[u.id] += this._size[v.id];
        return true;
    }
    
}