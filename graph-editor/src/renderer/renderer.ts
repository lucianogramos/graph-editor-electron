import { titleBarInit } from "./title-bar";
import { GraphManager } from "./graph-editor/graph-manager";
import { ToolManager, ToolType } from "./graph-editor/tool-manager";
import { updateTheme } from "./theme";
import { MatrixViewer } from "./graph-editor/matrix-viewer";
import { Toast } from "./toast";
import { Modal } from "./modal";

await updateTheme();
titleBarInit();

const editorElem = document.getElementById("editor") as HTMLDivElement;
const weightValueInput = document.getElementById('edge-weight-input') as HTMLInputElement;
const weightInputContainer = document.getElementById('edge-weight-container') as HTMLElement;
const matrixElem = document.getElementById("adjacency-matrix") as HTMLDivElement;
const editorTab = document.getElementById("editor-tab") as HTMLButtonElement;
const matrixTab = document.getElementById("matrix-tab") as HTMLButtonElement;
const matrixGridToggle = document.getElementById("matrix-grid-toggle") as HTMLButtonElement;
const editorTools = document.getElementById("editor-tools") as HTMLDivElement;

const toolManager = new ToolManager();
const graphManager = new GraphManager("editor", editorElem.clientWidth, editorElem.clientHeight, toolManager);
const clearAlgorithmHighlightsButton = document.getElementById('clear-algorithm-highlights-button') as HTMLButtonElement;
const stopAlgorithmButton = document.getElementById('stop-algorithm-button') as HTMLButtonElement;
const skipAlgorithmButton = document.getElementById('skip-algorithm-button') as HTMLButtonElement;
const toggleResultFocusButton = document.getElementById('toggle-result-focus-button') as HTMLButtonElement;
const currentGraphFileIndicator = document.getElementById('current-graph-file-indicator') as HTMLDivElement;
const currentGraphFileNameLabel = document.getElementById('current-graph-file-name') as HTMLSpanElement;
const currentGraphDirtyMarker = document.getElementById('current-graph-file-dirty-marker') as HTMLSpanElement;
const graphVertexCount = document.getElementById('graph-vertex-count') as HTMLSpanElement;
const graphEdgeCount = document.getElementById('graph-edge-count') as HTMLSpanElement;
const editorEmptyState = document.getElementById('editor-empty-state') as HTMLDivElement;
const algorithmResults = document.getElementById('algorithm-results') as HTMLDivElement;
const algorithmResultItems = document.getElementById('algorithm-result-items') as HTMLDivElement;
const zoomIndicator = document.getElementById('zoom-indicator') as HTMLDivElement;
const resetCanvasPositionButton = document.getElementById('reset-canvas-position-button') as HTMLButtonElement;
const resetCanvasZoomButton = document.getElementById('reset-canvas-zoom-button') as HTMLButtonElement;
const canvasViewControls = document.getElementById('canvas-view-controls') as HTMLDivElement;
const matrixViewer = new MatrixViewer(matrixElem, matrixGridToggle);
const canvas = graphManager.getCanvas();

let currentGraphFileName = 'Novo grafo';
let isEditorViewActive = true;
let algorithmIsAnimating = false;
let algorithmHasHighlights = false;
let zoomIndicatorTimeout: number | undefined;

graphManager.onUnsavedChangesChange((hasUnsavedChanges) => {
    updateCurrentGraphFileIndicator(hasUnsavedChanges);
});

function setCurrentGraphFileName(fileName: string): void {
    currentGraphFileName = fileName;
    updateCurrentGraphFileIndicator(graphManager.hasUnsavedChanges());
}

function updateCurrentGraphFileIndicator(hasUnsavedChanges: boolean): void {
    currentGraphFileNameLabel.textContent = currentGraphFileName;
    currentGraphDirtyMarker.textContent = hasUnsavedChanges ? '*' : '';
    currentGraphFileIndicator.dataset.unsaved = String(hasUnsavedChanges);
    currentGraphFileIndicator.title = currentGraphFileName;
}

graphManager.onGraphSummaryChange((vertexCount, edgeCount) => {
    graphVertexCount.textContent = String(vertexCount);
    graphEdgeCount.textContent = String(edgeCount);
    clearAlgorithmResults();
    updateEditorEmptyState();
});

function updateEditorEmptyState(): void {
    editorEmptyState.classList.toggle('hidden', !isEditorViewActive || graphManager.size() > 0);
}

graphManager.onZoomChange((zoomPercent) => {
    zoomIndicator.textContent = `${zoomPercent}%`;
    zoomIndicator.classList.remove('opacity-0');
    window.clearTimeout(zoomIndicatorTimeout);
    zoomIndicatorTimeout = window.setTimeout(() => {
        zoomIndicator.classList.add('opacity-0');
    }, 1800);
});

resetCanvasPositionButton.addEventListener('click', () => graphManager.resetCanvasPosition());
resetCanvasZoomButton.addEventListener('click', () => graphManager.resetZoom());

function setAlgorithmResult(label: string, value: number): void {
    const item = document.createElement('span');
    item.className = 'algorithm-result-item';
    item.append(`${label}: `);

    const formattedValue = document.createElement('strong');
    formattedValue.textContent = new Intl.NumberFormat('pt-BR', {
        maximumFractionDigits: 2
    }).format(value);
    item.append(formattedValue);

    algorithmResultItems.replaceChildren(item);
    algorithmResults.classList.remove('hidden');
}

function clearAlgorithmResults(): void {
    algorithmResultItems.replaceChildren();
    algorithmResults.classList.add('hidden');
}

graphManager.onHighlightsChange((hasHighlights) => {
    algorithmHasHighlights = hasHighlights;
    clearAlgorithmHighlightsButton?.classList.toggle('hidden', !hasHighlights || algorithmIsAnimating);
    toggleResultFocusButton?.classList.toggle('hidden', !hasHighlights);
    if (!hasHighlights) {
        toggleResultFocusButton?.setAttribute('aria-pressed', 'false');
        toggleResultFocusButton?.setAttribute('data-selected', 'false');
    }
});

graphManager.onAlgorithmAnimationChange((isAnimating) => {
    algorithmIsAnimating = isAnimating;
    stopAlgorithmButton?.classList.toggle('hidden', !isAnimating);
    skipAlgorithmButton?.classList.toggle('hidden', !isAnimating);
    clearAlgorithmHighlightsButton?.classList.toggle('hidden', !algorithmHasHighlights || isAnimating);
});

clearAlgorithmHighlightsButton?.addEventListener('click', () => {
    graphManager.resetHighlights();
    clearAlgorithmResults();
});
stopAlgorithmButton?.addEventListener('click', () => {
    graphManager.stopAlgorithmAnimation();
    clearAlgorithmResults();
});
skipAlgorithmButton?.addEventListener('click', () => graphManager.skipAlgorithmAnimation());
toggleResultFocusButton?.addEventListener('click', () => {
    const active = toggleResultFocusButton.getAttribute('aria-pressed') !== 'true';
    toggleResultFocusButton.setAttribute('aria-pressed', String(active));
    toggleResultFocusButton.setAttribute('data-selected', String(active));
    graphManager.setResultFocus(active);
});

if (editorTab && matrixTab) {
    editorTab.addEventListener("click", () => {
        isEditorViewActive = true;
        canvasViewControls.classList.remove("hidden");
        editorElem.classList.remove("hidden");
        matrixElem.classList.add("hidden");
        editorTools.classList.remove("hidden");
        editorTools.classList.add("flex");
        matrixGridToggle.classList.add("hidden");
        editorTab.setAttribute("data-selected", "true");
        matrixTab.removeAttribute("data-selected");
        canvas.setSize(editorElem.clientWidth, editorElem.clientHeight);
        updateEditorEmptyState();
    });

    matrixTab.addEventListener("click", () => {
        isEditorViewActive = false;
        canvasViewControls.classList.add("hidden");
        updateEditorEmptyState();
        matrixViewer.renderAdjacencyMatrix(graphManager.getVertices(), graphManager.getEdges());
        editorElem.classList.add("hidden");
        matrixElem.classList.remove("hidden");
        editorTools.classList.add("hidden");
        editorTools.classList.remove("flex");
        matrixGridToggle.classList.remove("hidden");
        matrixGridToggle.classList.add("flex");
        matrixTab.setAttribute("data-selected", "true");
        editorTab.removeAttribute("data-selected");
    });
}

let timeoutId: number | undefined = undefined;

window.addEventListener('resize', () => {
    clearTimeout(timeoutId);
    timeoutId = window.setTimeout(() => {
        canvas.setSize(editorElem.clientWidth, editorElem.clientHeight);
    }, 250);
});

window.addEventListener('keydown', (event) => {
    const activeElem = document.activeElement as HTMLElement;
    if (activeElem && ['INPUT', 'TEXTAREA'].includes(activeElem.tagName)) return;
    const key = event.key.toLowerCase();
    const ctrlKey = event.ctrlKey;
    if (ctrlKey) {
        event.preventDefault();
        if (key === 'n')
            newGraph();
        else if (key === 's')
            saveGraph();
        else if (key === 'o')
            openGraph();
    }
});

document.getElementById('new-graph-button')?.addEventListener('click', () => newGraph());
document.getElementById('open-graph-button')?.addEventListener('click', () => openGraph());
document.getElementById('save-file-button')?.addEventListener('click', () => saveGraph());
document.getElementById('export-adj-matrix-button')?.addEventListener('click', () => exportAdjMatrix());

async function newGraph(): Promise<void> {
    if (!graphManager.hasUnsavedChanges()) {
        await clearGraph();
        return;
    }

    new Modal({
        container: document.body,
        title: 'Salvar alterações?',
        text: 'Deseja salvar o grafo atual antes de criar um novo?',
        actions: [
            { label: 'Cancelar', onClick: () => undefined },
            { label: 'Descartar', onClick: () => clearGraph() },
            {
                label: 'Salvar',
                onClick: async () => {
                    if (await saveGraph()) await clearGraph();
                }
            }
        ]
    });
}

async function openGraph() {
    if (graphManager.hasUnsavedChanges()) {
        new Modal({
            container: document.body,
            title: 'Salvar alterações?',
            text: 'Deseja salvar o grafo atual antes de abrir outro?',
            actions: [
                { label: 'Cancelar', onClick: () => undefined },
                { label: 'Descartar', onClick: () => openGraphFile() },
                {
                    label: 'Salvar',
                    onClick: async () => {
                        if (await saveGraph()) await openGraphFile();
                    }
                }
            ]
        });
        return;
    }

    await openGraphFile();
}

async function openGraphFile(): Promise<void> {
    const data = await window.api.openGraph().catch((error: unknown) => {
        const detail = error instanceof Error ? error.message : String(error);
        new Toast(`Erro ao abrir o grafo: ${detail}`, 5000);
        return undefined;
    });
    if (!data) return;
    if (data.canceled || data.data === undefined) {
        if (data.message !== 'Graph opening operation cancelled') {
            new Toast('Não foi possível abrir o grafo.', 5000);
        }
        return;
    }
    graphManager.clear();
    graphManager.load(data.data);
    setCurrentGraphFileName(data.fileName ?? 'Novo grafo');
}

async function clearGraph(): Promise<void> {
    try {
        await window.api.clearGraph();
        graphManager.clear();
        setCurrentGraphFileName('Novo grafo');
    } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        new Toast(`Erro ao limpar o grafo: ${detail}`, 5000);
    }
}

async function saveGraph(): Promise<boolean> {
    const vertexRenderingData: Record<number, { x: number, y: number, label: string }> = {};
    const vertices = graphManager.getVertices();

    for (const v of vertices) {
        vertexRenderingData[v.getId()] = {
            x: v.getX(), y: v.getY(), label: v.getLabel()
        };
    }

    const response = await window.api.saveGraph(vertexRenderingData).catch((error: unknown) => {
        const detail = error instanceof Error ? error.message : String(error);
        new Toast(`Erro ao salvar o grafo: ${detail}`, 5000);
        return null;
    });
    if (!response) return false;

    if (!response.canceled) {
        setCurrentGraphFileName(response.fileName ?? currentGraphFileName);
        graphManager.markSaved();
        new Toast('Grafo salvo com sucesso.', 5000);
        return true;
    }
    if (response.message !== 'File saving cancelled') {
        new Toast(response.message ?? 'Não foi possível salvar o grafo.', 5000);
    }
    return false;
}

async function exportAdjMatrix(): Promise<void> {
    if (graphManager.size() === 0) {
        new Toast('Adicione pelo menos um vértice antes de exportar a matriz.', 5000);
        return;
    }

    const vertexLabels: Record<number, string> = {};
    for (const vertex of graphManager.getVertices()) {
        vertexLabels[vertex.getId()] = vertex.getLabel();
    }

    const response = await window.api.exportAdjMatrix(vertexLabels).catch((error: unknown) => {
        const detail = error instanceof Error ? error.message : String(error);
        new Toast(`Erro ao exportar a matriz: ${detail}`, 5000);
        return null;
    });
    if (!response) return;

    if (!response.canceled) {
        new Toast('Matriz de adjacência exportada com sucesso.', 5000);
    }
    else if (response.message !== 'File saving cancelled') {
        new Toast(response.message ?? 'Não foi possível exportar a matriz.', 5000);
    }
}

toolManager.init();

editorElem.addEventListener('auxclick', (e: MouseEvent) => {
    if (e.button === 1) e.preventDefault();
});

const edgeDirectedButton = document.getElementById('edge-directed-option') as HTMLButtonElement;
const edgeUndirectedButton = document.getElementById('edge-undirected-option') as HTMLButtonElement;
const edgeWeightedButton = document.getElementById('edge-weighted-option') as HTMLButtonElement;
const edgeUnweightedButton = document.getElementById('edge-unweighted-option') as HTMLButtonElement;

if (edgeDirectedButton && edgeUndirectedButton) {
    edgeDirectedButton.addEventListener('click', () => {
        edgeDirectedButton.setAttribute('data-selected', 'true');
        edgeUndirectedButton.setAttribute('data-selected', 'false');
        updateEdgeParameters();
    });
    
    edgeUndirectedButton.addEventListener('click', () => {
        edgeUndirectedButton.setAttribute('data-selected', 'true');
        edgeDirectedButton.setAttribute('data-selected', 'false');
        updateEdgeParameters();
    });
}

if (edgeWeightedButton && edgeUnweightedButton) {
    edgeWeightedButton.addEventListener('click', () => {
        edgeWeightedButton.setAttribute('data-selected', 'true');
        edgeUnweightedButton.setAttribute('data-selected', 'false');

        if (weightInputContainer) {
            weightInputContainer.classList.remove('hidden');
            weightInputContainer.classList.add('flex');
        }

        updateEdgeParameters();
    });

    edgeUnweightedButton.addEventListener('click', () => {
        edgeUnweightedButton.setAttribute('data-selected', 'true');
        edgeWeightedButton.setAttribute('data-selected', 'false');

        if (weightInputContainer) {
            weightInputContainer.classList.remove('flex');
            weightInputContainer.classList.add('hidden');
        }

        updateEdgeParameters();
    });
}

if (weightValueInput) {
    weightValueInput.addEventListener('input', () => {
        updateEdgeParameters();
    });
}

function updateEdgeParameters() {
    if (toolManager.getActiveTool() === 'edge') {
        const isWeighted = edgeWeightedButton?.getAttribute('data-selected') === 'true';
        const isDirected = edgeDirectedButton?.getAttribute('data-selected') === 'true';
        
        let weight = 1;
        if (isWeighted && weightValueInput) {
            weight = parseInt(weightValueInput.value, 10);
        }

        graphManager.enableEdgeCreation(isWeighted, isDirected, weight);
    }
}

toolManager.onToolChange((tool: ToolType) => {
    if (tool === 'edge') {
        updateEdgeParameters();
    }
    else {
        if (weightInputContainer) {
            weightInputContainer.classList.remove('flex');
            weightInputContainer.classList.add('hidden');
        }
    }
});

toolManager.setTool('vertex');

const bfsButton = document.getElementById('bfs-algorithm-button') as HTMLButtonElement;

if (bfsButton) {
    bfsButton.addEventListener('click', () => {
        if (graphManager.size() === 0) {
            alert('Adicione pelo menos um vértice ao grafo antes de executar a BFS.');
            return;
        }

        clearAlgorithmResults();
        alert('Selecione o vértice de origem.');
        graphManager.resetHighlights();
        toolManager.setTool('select');

        graphManager.waitForVertexSelection(async (startVertex) => {
            await graphManager.runBfs(startVertex.getId());
        });
    });
}

const dfsButton = document.getElementById('dfs-algorithm-button') as HTMLButtonElement;

if (dfsButton) {
    dfsButton.addEventListener('click', () => {
        if (graphManager.size() === 0) {
            alert('Adicione pelo menos um vértice ao grafo antes de executar a DFS.');
            return;
        }

        clearAlgorithmResults();
        alert('Selecione o vértice de origem.');
        graphManager.resetHighlights();
        toolManager.setTool('select');

        graphManager.waitForVertexSelection(async (startVertex) => {
            await graphManager.runDfs(startVertex.getId());
        });
    });
}

const dijkstraButton = document.getElementById('dijkstra-algorithm-button') as HTMLButtonElement;

if (dijkstraButton) {
    dijkstraButton.addEventListener('click', () => {
        if (graphManager.size() < 2) {
            alert('Adicione pelo menos dois vértices ao grafo antes de executar o Dijkstra.');
            return;
        }

        clearAlgorithmResults();
        graphManager.resetHighlights();
        toolManager.setTool('select');
        alert('Selecione o vértice de origem.');
        graphManager.waitForVertexSelection((sourceVertex) => {
            alert('Selecione o vértice de destino.');
            graphManager.waitForVertexSelection(async (targetVertex) => {
                const totalCost = await graphManager.runDijkstra(sourceVertex.getId(), targetVertex.getId());
                if (totalCost !== null) setAlgorithmResult('Dijkstra - Custo total', totalCost);
            });
        });
    });
}

const kruskalButton = document.getElementById('kruskal-algorithm-button') as HTMLButtonElement;

if (kruskalButton) {
    kruskalButton.addEventListener('click', async () => {
        if (graphManager.size() === 0) {
            alert('Adicione pelo menos um vértice ao grafo antes de executar o Kruskal.');
            return;
        }

        clearAlgorithmResults();
        toolManager.setTool('select');
        const totalCost = await graphManager.runKruskal();
        if (totalCost !== null) setAlgorithmResult('Kruskal - Custo Total', totalCost);
    });
}

const primButton = document.getElementById('prim-algorithm-button') as HTMLButtonElement;

if (primButton) {
    primButton.addEventListener('click', () => {
        if (graphManager.size() === 0) {
            alert('Adicione pelo menos um vértice ao grafo antes de executar o Prim.');
            return;
        }

        clearAlgorithmResults();
        graphManager.resetHighlights();
        toolManager.setTool('select');

        graphManager.waitForVertexSelection(async (startVertex) => {
            const totalWeight = await graphManager.runPrim(startVertex.getId());
            if (totalWeight !== null) setAlgorithmResult('Prim - Custo da MST', totalWeight);
        });
    });
}