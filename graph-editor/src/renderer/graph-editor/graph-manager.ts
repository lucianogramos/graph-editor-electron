import { Vertex } from './vertex';
import { Edge } from './edge';
import { SemiEdge } from './semi-edge'; 
import { ToolManager, ToolType } from './tool-manager';
import * as Graphics from '../graphics/graphics-gateway';
import { Canvas } from '../graphics/interface/canvas.interface';
import { Layer } from '../graphics/interface/layer.interface';
import { onChangeTheme } from '../theme';
import { VertexData, PrimResult } from '../../types/ipc';


export class GraphManager {
    private canvas: Canvas;
    private layer: Layer;
    private containerElem: HTMLElement | null;
    
    private vertices: Map<number, Vertex> = new Map();
    private edges: Edge[] = [];
    
    private firstSelectedVertex: Vertex | null = null;
    private semiEdge: SemiEdge | null = null; 
    private isEdgeCreationActive: boolean = false;
    
    private edgeWeighted: boolean = false;
    private edgeDirected: boolean = false;
    private edgeWeightValue: number = 1;
    
    private activeTool: ToolType = 'vertex'; 

    private nextVertexNumber: number = 1;

    private vertexObservers: Map<number, (type: string, eventData: { vertex: Vertex; x?: number; y?: number }) => void> = new Map();

    private onVertexPickCallback: ((vertex: Vertex) => void) | null = null;

    constructor(
        containerId: string, 
        width: number, 
        height: number, 
        private toolManager: ToolManager
    ) {
        this.containerElem = document.getElementById(containerId);
        this.canvas = Graphics.createCanvas(containerId, width, height);
        this.canvas.setDraggable(true);
        this.layer = Graphics.createLayer();
        this.canvas.addLayer(this.layer);
        this.layer.draw();

        this.toolManager.onToolChange((tool: ToolType) => {
            this.setTool(tool);
        });
        
        this.activeTool = this.toolManager.getActiveTool();

        this.bindEvents();
    }

    private bindEvents(): void {
        this.canvas.on('click', async (event: { domEvent?: MouseEvent; evt?: MouseEvent }) => {
            if (this.activeTool === 'vertex') {
                const domEvent = event.domEvent || event.evt;
                
                if (domEvent && domEvent.clientX !== undefined && this.containerElem) {
                    const rect = this.containerElem.getBoundingClientRect();
                    const x = domEvent.clientX - rect.left - this.canvas.x;
                    const y = domEvent.clientY - rect.top - this.canvas.y;
                    
                    await this.addVertex(x, y);
                }
            }
        });

        if (this.containerElem) {
            this.containerElem.addEventListener('mousemove', (domEvent: MouseEvent) => {
                if (this.activeTool === 'edge' && this.containerElem) {
                    const rect = this.containerElem.getBoundingClientRect();
                    const x = domEvent.clientX - rect.left - this.canvas.x;
                    const y = domEvent.clientY - rect.top - this.canvas.y;
                    
                    this.updateSemiEdgePointer(x, y);
                }
            });
        }

        onChangeTheme(() => {
            for (const [_, v] of this.vertices) {
                v.updateStyle();
            }
            for (const e of this.edges) {
                e.updateStyle();
            }
            this.layer.batchDraw();
        });
    }

    public getCanvas(): Canvas {
        return this.canvas;
    }

    public getLayer(): Layer {
        return this.layer;
    }

    public async addVertex(x: number, y: number): Promise<Vertex> {
        let backendId = Date.now();
        try {
            backendId = await window.api.addVertex();
        } catch (error) {
            console.error("Erro ao obter ID do vértice no backend:", error);
        }

        if (this.vertices.size === 0) {
            this.nextVertexNumber = 1;
        }

        const label = this.nextVertexNumber.toString();
        this.nextVertexNumber++;

        return this.createVertex(backendId, label, x, y);
    }

    private createVertex(id: number, label: string, x: number, y: number): Vertex {
        const newVertex = new Vertex(x, y, id, this.layer, label);
        
        newVertex.setDraggable(this.activeTool === 'select');
        
        const observerCallback = (type: string, eventData: { vertex: Vertex; x?: number; y?: number }) => this.processEvent(type, eventData);
        this.vertexObservers.set(newVertex.getId(), observerCallback);
        newVertex.addObserver(observerCallback);

        this.vertices.set(id, newVertex);
        this.layer.batchDraw();

        return newVertex;
    }

    public processEvent(type: string, eventData: { vertex: Vertex; x?: number; y?: number }): void {
        if (type === 'CLICK') {
            this.handleVertexClick(eventData.vertex);
        }
        else if (type === 'DBLCLICK') {
            if (this.activeTool === 'select') {
                eventData.vertex.openInlineEdit();
            }
        }
        else if (type === 'MOVE') {
            this.updateConnectedEdges(eventData.vertex);
        }
    }

    public setTool(tool: ToolType): void {
        this.activeTool = tool;
        
        const isSelectMode = (tool === 'select');
        
        for (const [_, vertex] of this.vertices) {
            vertex.setDraggable(isSelectMode);
        }
        
        if (tool !== 'edge') {
            this.disableEdgeCreation();
        }
    }

    private handleVertexClick(vertex: Vertex): void {
        if (this.onVertexPickCallback) {
            const callback = this.onVertexPickCallback;
            this.onVertexPickCallback = null;
            callback(vertex);
            return;
        }

        if (this.activeTool === 'eraser') {
            this.removeVertex(vertex);
            return;
        }

        if (!this.isEdgeCreationActive) return;

        if (this.firstSelectedVertex === vertex) {
            this.firstSelectedVertex = null;
            this.cleanupSemiEdge();
            this.addEdge(vertex, vertex);
            return;
        }

        if (!this.firstSelectedVertex) {
            this.firstSelectedVertex = vertex;
            this.cleanupSemiEdge();
            this.semiEdge = new SemiEdge(vertex.getX(), vertex.getY(), this.layer);
            this.layer.batchDraw();
        }
        else {
            const source = this.firstSelectedVertex;
            this.firstSelectedVertex = null;
            this.cleanupSemiEdge();
            this.addEdge(source, vertex);
        }
    }

    public updateSemiEdgePointer(x: number, y: number): void {
        if (this.semiEdge) {
            this.semiEdge.updateEndPoint(x, y);
            this.layer.batchDraw();
        }
    }

    private cleanupSemiEdge(): void {
        if (this.semiEdge) {
            this.semiEdge.destroy();
            this.semiEdge = null;
            this.layer.batchDraw();
        }
    }

    public async addEdge(source: Vertex, target: Vertex): Promise<Edge | null> {
        const weight = this.edgeWeighted ? this.edgeWeightValue : 1; 
        let backendEdgeId = Date.now();
        
        try {
            const res = await window.api.addEdge(source.getId(), target.getId(), weight, this.edgeWeighted, this.edgeDirected);
            backendEdgeId = res;
        } catch (error) {
            console.error("Erro ao registar aresta no backend:", error);
        }

        return this.createEdge(backendEdgeId, source, target, this.edgeWeighted, weight, this.edgeDirected);
    }

    private createEdge(id: number, source: Vertex, target: Vertex, weighted: boolean, weight: number, directed: boolean): Edge {
        const minV = Math.min(source.getId(), target.getId());
        const maxV = Math.max(source.getId(), target.getId());
        const existingPairEdges = this.edges.filter(
            e => (e.getSourceId() === minV && e.getTargetId() === maxV) ||
                 (e.getSourceId() === maxV && e.getTargetId() === minV)
        );
        const initialParallelIndex = existingPairEdges.length;
        const initialForceInvert = source.getId() > target.getId();

        const newEdge = new Edge(
            source.getId(),
            target.getId(),
            source.getX(),
            source.getY(),
            target.getX(),
            target.getY(),
            weighted,
            directed,
            weight,
            initialParallelIndex,
            initialForceInvert,
            this.layer,
            id
        );

        newEdge.onClick(() => {
            if (this.activeTool === 'eraser') {
                this.removeEdge(newEdge);
            }
        });

        this.edges.push(newEdge);
        this.reindexParallelEdges(source.getId(), target.getId());
        this.layer.batchDraw();

        return newEdge;
    }

    public async removeEdge(edge: Edge): Promise<void> {
        const edgeId = edge.getId();
        const sourceId = edge.getSourceId();
        const targetId = edge.getTargetId();

        try {
            await window.api.removeEdge(edgeId);
        } catch (error) {
            console.error("Erro ao remover aresta no backend:", error);
        }

        edge.destroy();
        this.edges = this.edges.filter(e => e !== edge);

        this.reindexParallelEdges(sourceId, targetId);
        this.layer.batchDraw();
    }

    public async removeVertex(vertex: Vertex): Promise<void> {
        const vertexId = vertex.getId();

        try {
            await window.api.removeVertex(vertexId);
        } catch (error) {
            console.error("Erro ao remover vértice no backend:", error);
        }

        const callback = this.vertexObservers.get(vertexId);
        if (callback) {
            vertex.removeObserver(callback);
            this.vertexObservers.delete(vertexId);
        }

        const connectedEdges = this.edges.filter(edge => edge.isConnectedTo(vertexId));
        
        const affectedPairs = new Set<string>();
        for (const edge of connectedEdges) {
            affectedPairs.add(`${Math.min(edge.getSourceId(), edge.getTargetId())}-${Math.max(edge.getSourceId(), edge.getTargetId())}`);
            await this.removeEdge(edge);
        }

        affectedPairs.forEach(pairKey => {
            const [v1, v2] = pairKey.split('-').map(Number);
            this.reindexParallelEdges(v1, v2);
        });

        vertex.destroy();

        this.vertices.delete(vertex.getId());
        this.layer.batchDraw();
    }

    public reindexParallelEdges(v1Id: number, v2Id: number): void {
        const minV = Math.min(v1Id, v2Id);
        const maxV = Math.max(v1Id, v2Id);

        const allPairEdges = this.edges.filter(
            e => (e.getSourceId() === minV && e.getTargetId() === maxV) ||
                 (e.getSourceId() === maxV && e.getTargetId() === minV)
        );

        allPairEdges.forEach((edge, idx) => {
            const forceInvert = edge.getSourceId() > edge.getTargetId();
            edge.setParallelIndex(idx, forceInvert);

            const s = this.vertices.get(edge.getSourceId());
            const t = this.vertices.get(edge.getTargetId());
            if (s && t) {
                edge.updatePosition(s.getX(), s.getY(), t.getX(), t.getY());
            }
        });
    }

    private updateConnectedEdges(vertex: Vertex): void {
        const vertexId = vertex.getId();
        
        for (const edge of this.edges) {
            if (edge.isConnectedTo(vertexId)) {
                const source = this.vertices.get(edge.getSourceId());
                const target = this.vertices.get(edge.getTargetId());

                if (source && target) {
                    edge.updatePosition(source.getX(), source.getY(), target.getX(), target.getY());
                }
            }
        }
        
        this.layer.batchDraw();
    }

    public enableEdgeCreation(weighted: boolean, directed: boolean, weight: number = 1): void {
        this.isEdgeCreationActive = true;
        this.edgeWeighted = weighted;
        this.edgeDirected = directed;
        this.edgeWeightValue = weight;
        this.firstSelectedVertex = null;
        this.cleanupSemiEdge();
    }

    public disableEdgeCreation(): void {
        this.isEdgeCreationActive = false;
        this.firstSelectedVertex = null;
        this.cleanupSemiEdge();
    }

    public load(data: VertexData[]): void {
        for (const vertexData of data) {
            this.createVertex(vertexData.id, vertexData.label, vertexData.x, vertexData.y);
        }
        for (const vertexData of data) {
            const v = this.vertices.get(vertexData.id);
            for (const [eId, vId, weight, weighted, directed] of vertexData.adjacencyList) {
                const u = this.vertices.get(vId);
                if (!v || !u || eId === -1) continue;
                this.createEdge(eId, v, u, weighted, weight, directed);
            }
        }
    }

    public getVertices(): Vertex[] {
        return Array.from(this.vertices.values());
    }

    public getEdges(): Edge[] {
        return this.edges;
    }

    public size(): number {
        return this.vertices.size;
    }

    private clear() {
        // Remover todos os vértices e arestas
    }

    public waitForVertexSelection(callback: (vertex: Vertex) => void): void {
        this.disableEdgeCreation();
        this.onVertexPickCallback = callback;
    }

    public resetHighlights(): void {
        for (const [_, v] of this.vertices) {
            v.highlight(false);
        }
        for (const e of this.edges) {
            e.highlight(false);
        }
    }

    public async animatePrim(result: PrimResult, delayMs: number = 600): Promise<string[]> {
        this.resetHighlights();
        const visitedLabels: string[] = [];

        if (result.visitedOrder.length === 0) {
            return visitedLabels;
        }

        const startId = result.visitedOrder[0];
        const startVertex = this.vertices.get(startId);
        if (startVertex) {
            startVertex.highlight(true);
            visitedLabels.push(startVertex.getLabel());
            await new Promise(resolve => setTimeout(resolve, delayMs));
        }

        for (const mstEdge of result.mstEdges) {
            const visualEdge = this.edges.find(e =>
                e.getWeight() === mstEdge.weight &&
                ((e.getSourceId() === mstEdge.u && e.getTargetId() === mstEdge.v) ||
                 (!e.isDirected() && e.getSourceId() === mstEdge.v && e.getTargetId() === mstEdge.u))
            );

            if (visualEdge) {
                visualEdge.highlight(true);
            }

            const targetVertex = this.vertices.get(mstEdge.v);
            if (targetVertex) {
                targetVertex.highlight(true);
                visitedLabels.push(targetVertex.getLabel());
            }

            await new Promise(resolve => setTimeout(resolve, delayMs));
        }

        return visitedLabels;
    }

    public async animateVisitedVertices(vertexIds: number[], delayMs: number = 600): Promise<string[]> {
        this.resetHighlights();
        const visitedLabels: string[] = [];

        for (const id of vertexIds) {
            const vertex = this.vertices.get(id);
            if (vertex) {
                vertex.highlight(true);
                visitedLabels.push(vertex.getLabel());
                await new Promise(resolve => setTimeout(resolve, delayMs));
            }
        }

        return visitedLabels;
    }

}