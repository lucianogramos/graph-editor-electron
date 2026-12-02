import { BfsImpl } from "./algorithm/bfs-impl";
import { DfsImpl } from "./algorithm/dfs-impl";
import { DijkstraImpl, DijkstraResult } from "./algorithm/dijkstra-impl";
import { KruskalImpl, KruskalResult } from "./algorithm/kruskal-impl";
import { PrimImpl, PrimResult } from "./algorithm/prim-impl";
import { EdgeImpl } from "./edge-impl";
import { Edge } from "./edge.interface";
import { Graph } from "./graph.interface";
import { VertexImpl } from "./vertex-impl";
import { Vertex } from "./vertex.interface";

export class GraphImpl implements Graph {
    private _currentVertexId = 0;
    private _currentEdgeId = 0;
    private _verticesMap: Map<number, Vertex> = new Map<number, Vertex>();
    private _edgesMap: Map<number, Edge> = new Map<number, Edge>();
    private _edgesIdMap: WeakMap<Edge, number> = new WeakMap<Edge, number>();

    private idStack: number[] = [0];

    public createVertex(): number {
        const id = this.idStack.pop();
        if (this.idStack.length === 0) {
            this.idStack.push(id! + 1);
        }
        this._verticesMap.set(id!, new VertexImpl(id!));
        return this._currentVertexId++;
    }

    public removeVertex(id: number): boolean {
        const v = this.getVertex(id);
        if (v === undefined) return false;
        
        if (id + 1 === this.idStack[0])
            this.idStack[0] = id;
        else
            this.idStack.push(id);
        
        const edges = v.getIncidentEdges();
        for (const e of edges)
            this.deleteEdgeOfMapsByEdge(e);
        v.removeAllEdges();
        return this._verticesMap.delete(id);
    }

    public connectVertices(uId: number, vId: number, weight: number, weighted: boolean, directed: boolean): number {
        const u = this.getVertex(uId);
        const v = this.getVertex(vId);
        if (u === undefined || v === undefined)
            return -1;
        
        const e = new EdgeImpl(this._currentEdgeId, u, v, weight, weighted, directed);
        this._edgesMap.set(this._currentEdgeId, e);
        this._edgesIdMap.set(e, this._currentEdgeId);
        return this._currentEdgeId++;
    }

    public disconnectVertices(id: number): boolean {
        const e = this._edgesMap.get(id);
        if (e === undefined) return false;
        e.u.removeEdge(e);
        this.deleteEdgeOfMaps(id, e);
        return true;
    }

    public getVertex(id: number): Vertex | undefined {
        return this._verticesMap.get(id);
    }

    public getVertices(): Vertex[] {
        return Array.from(this._verticesMap.values());
    }

    public hasVertex(id: number): boolean {
        return this._verticesMap.has(id);
    }

    public getEdges(): Edge[] {
        return Array.from(this._edgesMap.values());
    }

    public clear(): void {
        this._verticesMap.clear();
        this._edgesMap.clear();
        this._edgesIdMap = new WeakMap();
        this._currentVertexId = 0;
        this._currentEdgeId = 0;
        this.idStack = [0];
    }

    public size(): number {
        return this._verticesMap.size;
    }

    public dfs(sourceId: number) {
        return new DfsImpl(this, sourceId).run();
    }

    public bfs(sourceId: number) {
        return new BfsImpl(this, sourceId).run();
    }

    public dijkstra(sourceId: number, targetId: number): DijkstraResult {
        return new DijkstraImpl(this, sourceId, targetId).run();
    }

    public kruskal(): KruskalResult {
        return new KruskalImpl(this).run();
    }

    public prim(sourceId: number): PrimResult {
        return new PrimImpl(this, sourceId).run();
    }

    private deleteEdgeOfMapsById(id: number) {
        const e = this._edgesMap.get(id);
        if (e === undefined) return;
        this._edgesMap.delete(id);
        this._edgesIdMap.delete(e);
    }

    private deleteEdgeOfMapsByEdge(e: Edge) {
        const id = this._edgesIdMap.get(e);
        if (id === undefined) return;
        this._edgesMap.delete(id);
        this._edgesIdMap.delete(e);
    }

    private deleteEdgeOfMaps(id: number, e: Edge) {
        this._edgesMap.delete(id);
        this._edgesIdMap.delete(e);
    }
}