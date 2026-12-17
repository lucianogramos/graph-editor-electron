import { Vertex } from './vertex';
import { Edge } from './edge';
import { SemiEdge } from './semi-edge'; 
import { ToolManager, ToolType } from './tool-manager';
import * as Graphics from '../graphics/graphics-gateway';
import { Canvas } from '../graphics/interface/canvas.interface';
import { Layer } from '../graphics/interface/layer.interface';
import { onChangeTheme } from '../theme';
import {
    DijkstraResult,
    KruskalResult,
    PrimResult,
    TraversalResult,
    VertexData
} from '../../types/ipc';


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

    private vertexObservers: Map<number, (type: string, eventData: { vertex: Vertex; x?: number; y?: number }) => void> = new Map();

    private onVertexPickCallback: ((vertex: Vertex) => void) | null = null;
    private onHighlightsChangeCallback: ((hasHighlights: boolean) => void) | null = null;
    private onUnsavedChangesChangeCallback: ((hasUnsavedChanges: boolean) => void) | null = null;
    private onGraphSummaryChangeCallback: ((vertexCount: number, edgeCount: number) => void) | null = null;
    private onAlgorithmAnimationChangeCallback: ((isAnimating: boolean) => void) | null = null;
    private onZoomChangeCallback: ((zoomPercent: number) => void) | null = null;
    private hasAlgorithmHighlights: boolean = false;
    private resultFocusActive: boolean = false;
    private unsavedChanges: boolean = false;
    private algorithmAnimationId: number = 0;
    private cancelAnimationWait: (() => void) | null = null;
    private skipAnimationCallback: (() => void) | null = null;

    constructor(
        containerId: string, 
        width: number, 
        height: number, 
        private toolManager: ToolManager
    ) {
        this.containerElem = document.getElementById(containerId);
        this.canvas = Graphics.createCanvas(containerId, width, height);
        this.canvas.setDraggable(true);
        this.updateGridPosition();
        this.canvas.on('dragmove', () => this.updateGridPosition());
        this.layer = Graphics.createLayer();
        this.canvas.addLayer(this.layer);
        this.layer.draw();

        this.toolManager.onToolChange((tool: ToolType) => {
            this.setTool(tool);
        });
        
        this.activeTool = this.toolManager.getActiveTool();

        this.bindEvents();
    }

    private updateGridPosition(): void {
        const workspace = this.containerElem?.closest<HTMLElement>('.workspace');
        if (!workspace) return;

        workspace.style.setProperty('--grid-offset-x', `${this.canvas.x}px`);
        workspace.style.setProperty('--grid-offset-y', `${this.canvas.y}px`);
        workspace.style.setProperty('--grid-size', `${28 * this.canvas.scale}px`);
    }

    private bindEvents(): void {
        this.canvas.on('click', async (event: { domEvent?: MouseEvent; evt?: MouseEvent }) => {
            if (this.activeTool === 'vertex') {
                const domEvent = event.domEvent || event.evt;
                
                if (domEvent && domEvent.clientX !== undefined && this.containerElem) {
                    const rect = this.containerElem.getBoundingClientRect();
                    const x = (domEvent.clientX - rect.left - this.canvas.x) / this.canvas.scale;
                    const y = (domEvent.clientY - rect.top - this.canvas.y) / this.canvas.scale;
                    
                    await this.addVertex(x, y);
                }
            }
        });

        if (this.containerElem) {
            this.containerElem.addEventListener('wheel', (event: WheelEvent) => {
                event.preventDefault();
                if (!this.containerElem) return;

                const rect = this.containerElem.getBoundingClientRect();
                const nextScale = Math.min(5, Math.max(
                    0.1,
                    this.canvas.scale * (event.deltaY < 0 ? 1.1 : 1 / 1.1)
                ));
                if (nextScale === this.canvas.scale) return;

                this.canvas.zoomAt({
                    x: event.clientX - rect.left,
                    y: event.clientY - rect.top
                }, nextScale);
                this.updateGridPosition();
                this.onZoomChangeCallback?.(Math.round(nextScale * 100));
            }, { passive: false });

            this.containerElem.addEventListener('mousemove', (domEvent: MouseEvent) => {
                if (this.activeTool === 'edge' && this.containerElem) {
                    const rect = this.containerElem.getBoundingClientRect();
                    const x = (domEvent.clientX - rect.left - this.canvas.x) / this.canvas.scale;
                    const y = (domEvent.clientY - rect.top - this.canvas.y) / this.canvas.scale;
                    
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

    public resetCanvasPosition(): void {
        this.canvas.setPosition(0, 0);
        this.updateGridPosition();
    }

    public resetZoom(): void {
        this.canvas.resetZoom();
        this.updateGridPosition();
        this.onZoomChangeCallback?.(100);
    }

    public onZoomChange(callback: (zoomPercent: number) => void): void {
        this.onZoomChangeCallback = callback;
    }

    public async addVertex(x: number, y: number): Promise<Vertex> {
        let backendId = Date.now();
        try {
            backendId = await window.api.addVertex();
        } catch (error) {
            console.error("Erro ao obter ID do vértice no backend:", error);
        }

        const label = backendId.toString();

        return this.createVertex(backendId, label, x, y);
    }

    private createVertex(id: number, label: string, x: number, y: number): Vertex {
        const newVertex = new Vertex(x, y, id, this.layer, label);
        newVertex.setResultFocus(this.resultFocusActive);
        
        newVertex.setDraggable(this.activeTool === 'select');
        
        const observerCallback = (type: string, eventData: { vertex: Vertex; x?: number; y?: number }) => this.processEvent(type, eventData);
        this.vertexObservers.set(newVertex.getId(), observerCallback);
        newVertex.addObserver(observerCallback);

        this.vertices.set(id, newVertex);
        this.markDirty();
        this.notifyGraphSummaryChange();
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
            this.markDirty();
        }
        else if (type === 'LABEL_CHANGE') {
            this.markDirty();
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
        newEdge.setResultFocus(this.resultFocusActive);

        newEdge.onClick(() => {
            if (this.activeTool === 'eraser') {
                this.removeEdge(newEdge);
            }
        });

        this.edges.push(newEdge);
        this.markDirty();
        this.notifyGraphSummaryChange();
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
        this.markDirty();
        this.notifyGraphSummaryChange();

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
        this.markDirty();
        this.notifyGraphSummaryChange();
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
        this.markSaved();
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

    public hasUnsavedChanges(): boolean {
        return this.unsavedChanges;
    }

    public markSaved(): void {
        if (!this.unsavedChanges) return;
        this.unsavedChanges = false;
        this.onUnsavedChangesChangeCallback?.(false);
    }

    private markDirty(): void {
        if (this.unsavedChanges) return;
        this.unsavedChanges = true;
        this.onUnsavedChangesChangeCallback?.(true);
    }

    public clear(): void {
        this.resetHighlights();
        this.disableEdgeCreation();
        this.onVertexPickCallback = null;

        for (const edge of this.edges) {
            edge.destroy();
        }
        for (const [id, vertex] of this.vertices) {
            const observer = this.vertexObservers.get(id);
            if (observer) vertex.removeObserver(observer);
            vertex.destroy();
        }

        this.edges = [];
        this.vertices.clear();
        this.vertexObservers.clear();
        this.markSaved();
        this.notifyGraphSummaryChange();
        this.layer.batchDraw();
    }

    public waitForVertexSelection(callback: (vertex: Vertex) => void): void {
        this.disableEdgeCreation();
        this.onVertexPickCallback = callback;
    }

    public onHighlightsChange(callback: (hasHighlights: boolean) => void): void {
        this.onHighlightsChangeCallback = callback;
        callback(this.hasAlgorithmHighlights);
    }

    public onUnsavedChangesChange(callback: (hasUnsavedChanges: boolean) => void): void {
        this.onUnsavedChangesChangeCallback = callback;
        callback(this.unsavedChanges);
    }

    public onGraphSummaryChange(callback: (vertexCount: number, edgeCount: number) => void): void {
        this.onGraphSummaryChangeCallback = callback;
        this.notifyGraphSummaryChange();
    }

    private notifyGraphSummaryChange(): void {
        this.onGraphSummaryChangeCallback?.(this.vertices.size, this.edges.length);
    }

    private setAlgorithmHighlights(active: boolean): void {
        if (this.hasAlgorithmHighlights === active) return;
        this.hasAlgorithmHighlights = active;
        this.onHighlightsChangeCallback?.(active);
    }

    public resetHighlights(): void {
        this.setResultFocus(false);
        for (const [_, v] of this.vertices) {
            v.highlight(false);
        }
        for (const e of this.edges) {
            e.highlight(false);
        }
        this.setAlgorithmHighlights(false);
    }

    public setResultFocus(active: boolean): void {
        if (this.resultFocusActive === active) return;

        this.resultFocusActive = active;
        for (const vertex of this.vertices.values()) {
            vertex.setResultFocus(active);
        }
        for (const edge of this.edges) {
            edge.setResultFocus(active);
        }
        this.layer.batchDraw();
    }

    private async animateResult(
        vertexIds: number[],
        edgeIds: number[],
        delayMs: number = 600
    ): Promise<boolean> {
        const animationId = ++this.algorithmAnimationId;
        this.resetHighlights();
        let nextIndex = 0;
        this.setAlgorithmAnimating(true);

        try {
            for (let i = 0; i < vertexIds.length; i++) {
                if (animationId !== this.algorithmAnimationId) {
                    return false;
                }

                this.highlightAlgorithmResultItem(vertexIds, edgeIds, i);
                nextIndex = i + 1;
                await new Promise<void>(resolve => {
                    const timeout = window.setTimeout(() => {
                        this.cancelAnimationWait = null;
                        this.skipAnimationCallback = null;
                        resolve();
                    }, delayMs);
                    this.cancelAnimationWait = () => {
                        window.clearTimeout(timeout);
                        this.cancelAnimationWait = null;
                        resolve();
                    };
                    this.skipAnimationCallback = () => {
                        for (let remainingIndex = nextIndex; remainingIndex < vertexIds.length; remainingIndex++) {
                            this.highlightAlgorithmResultItem(vertexIds, edgeIds, remainingIndex);
                            nextIndex = remainingIndex + 1;
                        }
                        this.cancelAnimationWait?.();
                    };
                });

                if (animationId !== this.algorithmAnimationId) return false;
                if (nextIndex >= vertexIds.length) break;
            }

            return true;
        } finally {
            if (animationId === this.algorithmAnimationId) {
                this.skipAnimationCallback = null;
                this.setAlgorithmAnimating(false);
            }
        }
    }

    private highlightAlgorithmResultItem(vertexIds: number[], edgeIds: number[], index: number): void {
        let highlighted = false;
        const vertex = this.vertices.get(vertexIds[index]);
        if (vertex) {
            vertex.highlight(true);
            highlighted = true;
        }

        const edgeId = edgeIds[index - 1];
        if (edgeId !== undefined) {
            const edge = this.edges.find(candidate => candidate.getId() === edgeId);
            if (edge) {
                edge.highlight(true);
                highlighted = true;
            }
        }

        if (highlighted) this.setAlgorithmHighlights(true);
    }

    private setAlgorithmAnimating(isAnimating: boolean): void {
        this.onAlgorithmAnimationChangeCallback?.(isAnimating);
    }

    public stopAlgorithmAnimation(): void {
        if (!this.cancelAnimationWait) return;
        this.algorithmAnimationId++;
        this.skipAnimationCallback = null;
        this.cancelAnimationWait();
        this.resetHighlights();
        this.setAlgorithmAnimating(false);
    }

    public skipAlgorithmAnimation(): void {
        this.skipAnimationCallback?.();
    }

    public onAlgorithmAnimationChange(callback: (isAnimating: boolean) => void): void {
        this.onAlgorithmAnimationChangeCallback = callback;
        callback(this.cancelAnimationWait !== null);
    }

    public async runBfs(sourceVertexId: number): Promise<void> {
        const result: TraversalResult = await window.api.runBfs(sourceVertexId);
        await this.animateResult(result.visitedOrder, result.edgeIds);
        const labels = result.visitedOrder.map(id => this.vertices.get(id)?.getLabel() ?? String(id));
        alert(`Ordem de visitação (BFS): ${labels.join(' → ')}`);
    }

    public async runDfs(sourceVertexId: number): Promise<void> {
        const result: TraversalResult = await window.api.runDfs(sourceVertexId);
        await this.animateResult(result.visitedOrder, result.edgeIds);
        const labels = result.visitedOrder.map(id => this.vertices.get(id)?.getLabel() ?? String(id));
        alert(`Ordem de visitação (DFS): ${labels.join(' → ')}`);
    }

    public async runDijkstra(sourceVertexId: number, targetVertexId: number): Promise<number | null> {
        const result: DijkstraResult = await window.api.runDijkstra(sourceVertexId, targetVertexId);
        console.log(result);
        if (result.path.length === 0) {
            this.resetHighlights();
            alert('Não existe caminho entre os vértices selecionados.');
            return null;
        }

        const completed = await this.animateResult(result.path, result.edgeIds);
        const labels = result.path.map(id => this.vertices.get(id)?.getLabel() ?? String(id));
        alert(`Menor caminho (Dijkstra): ${labels.join(' → ')}\nCusto total: ${result.totalCost}`);
        return completed ? result.totalCost : null;
    }

    public async runKruskal(): Promise<number | null> {
        const result: KruskalResult = await window.api.runKruskal();
        const edgeIds = result.edges.map(([edgeId]) => edgeId);
        const vertexIds = Array.from(new Set(result.edges.flatMap(([, u, v]) => [u, v])));
        const completed = await this.animateResult(vertexIds, edgeIds);
        const selectedEdges = result.edges.map(([, u, v]) => {
            const source = this.vertices.get(u)?.getLabel() ?? String(u);
            const target = this.vertices.get(v)?.getLabel() ?? String(v);
            return `${source} - ${target}`;
        });
        alert(`Arestas selecionadas (Kruskal):\n${selectedEdges.join('\n') || 'Nenhuma aresta.'}`);
        return completed ? result.cost : null;
    }

    public async runPrim(sourceVertexId: number): Promise<number | null> {
        const result: PrimResult = await window.api.runPrim(sourceVertexId);
        const completed = await this.animateResult(
            result.visitedOrder,
            result.mstEdges.map(edge => edge.edgeId)
        );
        const labels = result.visitedOrder.map(id => this.vertices.get(id)?.getLabel() ?? String(id));
        alert(`Árvore geradora mínima (Prim) - Custo total: ${result.totalWeight}\nOrdem de inclusão: ${labels.join(' → ')}`);
        return completed ? result.totalWeight : null;
    }

}