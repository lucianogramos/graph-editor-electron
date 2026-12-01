import { titleBarInit } from "./title-bar";
import { GraphManager } from "./graph-editor/graph-manager";
import { ToolManager, ToolType } from "./graph-editor/tool-manager";
import { updateTheme } from "./theme";
import { MatrixViewer } from "./graph-editor/matrix-viewer";
import { Modal } from "./modal";

await updateTheme();
titleBarInit();

/* new Modal({
    container: document.getElementById('root')!,
    width: 500,
    height: 300,
    title: 'Teste',
    text: 'Opção'
})
*/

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
const matrixViewer = new MatrixViewer(matrixElem, matrixGridToggle);
const canvas = graphManager.getCanvas();

if (editorTab && matrixTab) {
    editorTab.addEventListener("click", () => {
        editorElem.classList.remove("hidden");
        matrixElem.classList.add("hidden");
        editorTools.classList.remove("hidden");
        editorTools.classList.add("flex");
        matrixGridToggle.classList.add("hidden");
        editorTab.setAttribute("data-selected", "true");
        matrixTab.removeAttribute("data-selected");
        canvas.setSize(editorElem.clientWidth, editorElem.clientHeight);
    });

    matrixTab.addEventListener("click", () => {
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
        if (key === 's')
            saveGraph();
        else if (key === 'o')
            openGraph();
    }
});

document.getElementById('open-graph-button')?.addEventListener('click', () => openGraph());
document.getElementById('save-file-button')?.addEventListener('click', () => saveGraph());

async function openGraph() {
    if (graphManager.size() > 0) {
        // Mostrar pequeno modal no centro da tela, perguntando para o usuario se ele quer salvar o grafo atual

    }
    const data = await window.api.openGraph();
    if (data.canceled || data.data === undefined) {
        // Mostrar toast na parte inferior direita da tela com mensagem de erro
        return;
    }
    graphManager.load(data.data);
}

async function saveGraph() {
    const vertexRenderingData: Record<number, { x: number, y: number, label: string }> = {};
    const vertices = graphManager.getVertices();

    for (const v of vertices) {
        vertexRenderingData[v.getId()] = {
            x: v.getX(), y: v.getY(), label: v.getLabel()
        };
    }

    const response = await window.api.saveGraph(vertexRenderingData);

    if (!response.canceled) {
        // Mostrar toast na parte inferior direita da tela com mensagem de sucesso
        return;
    }
    // Mostrar toast na parte inferior direita da tela com a mensagem de erro
}

toolManager.init();

editorElem.addEventListener('auxclick', (e: MouseEvent) => {
    if (e.button === 1) e.preventDefault();
});

let edgeTypeSelected = false;
let edgeWeightSelected = false;

const edgeDirectedButton = document.getElementById('edge-directed-option') as HTMLButtonElement;
const edgeUndirectedButton = document.getElementById('edge-undirected-option') as HTMLButtonElement;
const edgeWeightedButton = document.getElementById('edge-weighted-option') as HTMLButtonElement;
const edgeUnweightedButton = document.getElementById('edge-unweighted-option') as HTMLButtonElement;

if (edgeDirectedButton && edgeUndirectedButton) {
    edgeDirectedButton.addEventListener('click', () => {
        edgeDirectedButton.setAttribute('data-selected', 'true');
        edgeUndirectedButton.setAttribute('data-selected', 'false');
        edgeTypeSelected = true;
        updateEdgeParameters();
    });
    
    edgeUndirectedButton.addEventListener('click', () => {
        edgeUndirectedButton.setAttribute('data-selected', 'true');
        edgeDirectedButton.setAttribute('data-selected', 'false');
        edgeTypeSelected = true;
        updateEdgeParameters();
    });
}

if (edgeWeightedButton && edgeUnweightedButton) {
    edgeWeightedButton.addEventListener('click', () => {
        edgeWeightedButton.setAttribute('data-selected', 'true');
        edgeUnweightedButton.setAttribute('data-selected', 'false');
        edgeWeightSelected = true;

        if (weightInputContainer) {
            weightInputContainer.classList.remove('hidden');
            weightInputContainer.classList.add('flex');
        }

        updateEdgeParameters();
    });

    edgeUnweightedButton.addEventListener('click', () => {
        edgeUnweightedButton.setAttribute('data-selected', 'true');
        edgeWeightedButton.setAttribute('data-selected', 'false');
        edgeWeightSelected = true;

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
        if (!edgeTypeSelected || !edgeWeightSelected) {
            graphManager.disableEdgeCreation();
            return;
        }

        const isWeighted = edgeWeightedButton?.getAttribute('data-selected') === 'true';
        const isDirected = edgeDirectedButton?.getAttribute('data-selected') === 'true';
        
        let weight = 1;
        if (isWeighted && weightValueInput) {
            weight = parseFloat(weightValueInput.value) || 1;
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

        graphManager.resetHighlights();
        toolManager.setTool('select');

        graphManager.waitForVertexSelection(async (startVertex) => {
            const visitedIds = await window.api.runBfs(startVertex.getId());
            const visitedLabels = await graphManager.animateVisitedVertices(visitedIds, 600);
            
            alert(`Ordem de visitação (BFS): ${visitedLabels.join(' → ')}`);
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

        graphManager.resetHighlights();
        toolManager.setTool('select');

        graphManager.waitForVertexSelection(async (startVertex) => {
            const visitedIds = await window.api.runDfs(startVertex.getId());
            const visitedLabels = await graphManager.animateVisitedVertices(visitedIds, 600);
            
            alert(`Ordem de visitação (DFS): ${visitedLabels.join(' → ')}`);
        });
    });
}

const primButton = document.getElementById('prim-algorithm-button') as HTMLButtonElement;

if (primButton) {
    primButton.addEventListener('click', () => {
        if (graphManager.size() === 0) {
            alert('Adicione pelo menos um vértice ao grafo antes de executar o Prim.');
            return;
        }

        graphManager.resetHighlights();
        toolManager.setTool('select');

        graphManager.waitForVertexSelection(async (startVertex) => {
            const result = await window.api.runPrim(startVertex.getId());
            const visitedLabels = await graphManager.animatePrim(result, 600);
            
            alert(`MST (Prim) - Custo total: ${result.totalWeight}\nOrdem de inclusão: ${visitedLabels.join(' → ')}`);
        });
    });
}