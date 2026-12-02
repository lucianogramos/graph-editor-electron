import { app, ipcMain, BrowserWindow, dialog } from 'electron';
import { IPC_CHANNELS } from '../shared/channels';
import { AppWindow } from './app-window';
import { Themes } from './components/themes/types';
import { themeService } from './components/themes/theme-gateway';
import { createGraph } from './components/graph/graph-gateway';
import { fileService } from './components/files/file-gateway';

const appWindow = new AppWindow();
const graph = createGraph();

app.whenReady().then(() => {
    appWindow.createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            appWindow.createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

ipcMain.on(IPC_CHANNELS.QUIT, () => {
    app.quit();
});

// Save/Load Graph Channels

interface VertexData {
    id: number;
    adjacencyList: [number, number, boolean, boolean][];
    x: number;
    y: number;
    label: string;
}

interface VertexResponseData {
    id: number;
    adjacencyList: [number, number, number, boolean, boolean][];
    x: number;
    y: number;
    label: string;
}

function escapeCsvValue(value: string): string {
    return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

ipcMain.handle(IPC_CHANNELS.OPEN_GRAPH, async (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);

    const result = await dialog.showOpenDialog(window!, {
        title: 'Abrir Grafo',
        defaultPath: app.getPath('documents'),
        filters: [
            { name: 'Arquivos JSON', extensions: ['json'] }
        ]
    })

    if (result.canceled || !result.filePaths) {
        return { canceled: true, message: 'Graph opening operation cancelled' };
    }

    const data = fileService.readSync(result.filePaths[0], 'object') as VertexData[];

    graph.clear();

    const newData: Map<number, VertexResponseData & { newId: number }> = new Map();

    for (const vertexData of data) {
        const id = graph.createVertex();
        newData.set(vertexData.id, { 
            ...vertexData,
            adjacencyList: vertexData.adjacencyList.map(v => [-1, ...v]),
            newId: id
        });
    }

    const visited = new Array<boolean>(graph.size());

    for (const [_, vertexData] of newData) {
        let i = 0;
        for (const [_, vId, weight, weighted, directed] of vertexData.adjacencyList) {
            const vNewId = newData.get(vId)?.newId;
            if (vNewId === undefined) {
                graph.clear();
                return { canceled: true, message: 'Invalid vertex id' }
            }
            if (!directed && visited[vNewId]) {
                i++;
                continue;
            }
            const newEdgeId = graph.connectVertices(vertexData.newId, vNewId, weight, weighted, directed);
            vertexData.adjacencyList[i++][0] = newEdgeId;
        }
        visited[vertexData.newId] = true;
    }

    const response: VertexResponseData[] = [];

    for (const [_, v] of newData) {
        response.push({
            id: v.newId,
            adjacencyList: v.adjacencyList,
            x: v.x,
            y: v.y,
            label: v.label
        });
    }

    return {
        canceled: false,
        data: response
    };
});

ipcMain.handle(IPC_CHANNELS.SAVE_GRAPH, async (event, vertexRenderingData: {[id: number]: { x: number, y: number, label: string }}) => {
    if (graph.size() === 0)
        return { canceled: true, message: 'The graph is empty' };

    const window = BrowserWindow.fromWebContents(event.sender);

    const result = await dialog.showSaveDialog(window!, {
        title: 'Salvar Grafo',
        defaultPath: app.getPath('documents'),
        filters: [
            { name: 'Arquivos JSON', extensions: ['json'] }
        ]
    });

    // Se o usuário fechou ou cancelou a janela ou filePath for uma string vazia
    if (result.canceled || !result.filePath) {
        return { canceled: true, message: 'File saving cancelled' };
    }

    const data: VertexData[] = [];
    const vertices = graph.getVertices();

    for (const v of vertices) {
        const list = v.getAdjacencyList();
        const renderingData = vertexRenderingData[v.id];
        data.push({
            id: v.id,
            adjacencyList: list.map(e => [e[0].id, e[1], e[2], e[3]]),
            ...renderingData
        });
    }

    interface SaveFileError {
        error: boolean;
        data?: NodeJS.ErrnoException;
    }

    let filePath = result.filePath;
    if (!filePath.toLowerCase().endsWith('.json')) filePath += '.json';

    const ret = await new Promise<SaveFileError>((resolve, reject) => {
        fileService.writeAsync(filePath, JSON.stringify(data), (error) => {
            if (error === null) resolve({ error: false });
            reject({ error: true, data: error });
        });
    });

    if (!ret.error) return { canceled: false };
    return {
        canceled: true,
        message: ret.data!.message
    };
});

ipcMain.handle(
    IPC_CHANNELS.EXPORT_ADJ_MATRIX,
    async (event, vertexLabels: Record<number, string>) => {
        const vertices = graph.getVertices();
        if (vertices.length === 0) {
            return { canceled: true, message: 'The adjacency matrix is empty' };
        }

        const edges = graph.getEdges();
        const matrix = [
            ['', ...vertices.map(vertex => vertexLabels[vertex.id] ?? String(vertex.id))],
            ...vertices.map(rowVertex => {
                const row = [vertexLabels[rowVertex.id] ?? String(rowVertex.id)];
                for (const columnVertex of vertices) {
                    let value = 0;
                    let edgeExists = false;

                    for (const edge of edges) {
                        const matches = edge.u.id === rowVertex.id && edge.v.id === columnVertex.id;
                        const matchesUndirected = !edge.directed &&
                            edge.u.id !== edge.v.id &&
                            edge.u.id === columnVertex.id && edge.v.id === rowVertex.id;

                        if (matches || matchesUndirected) {
                            edgeExists = true;
                            value += edge.weighted ? edge.weight : 1;
                        }
                    }

                    row.push(edgeExists ? value.toString() : 'N/A');
                }
                return row;
            })
        ];
        const csv = matrix
            .map(row => row.map(escapeCsvValue).join(','))
            .join('\r\n');

        const window = BrowserWindow.fromWebContents(event.sender);
        const result = await dialog.showSaveDialog(window!, {
            title: 'Exportar Matriz de Adjacência',
            defaultPath: fileService.join(app.getPath('documents'), 'matriz-de-adjacencia.csv'),
            filters: [
                { name: 'Arquivos CSV', extensions: ['csv'] }
            ]
        });

        if (result.canceled || !result.filePath) {
            return { canceled: true, message: 'File saving cancelled' };
        }

        const filePath = result.filePath.toLowerCase().endsWith('.csv')
            ? result.filePath
            : `${result.filePath}.csv`;

        await new Promise<void>((resolve, reject) => {
            fileService.writeAsync(filePath, csv, (error) => {
                if (error) {
                    reject(error);
                    return;
                }
                resolve();
            });
        });

        return { canceled: false };
    }
);

// Theme Channels

ipcMain.handle(IPC_CHANNELS.GET_THEME, () => {
    return themeService.getCurrentTheme();
});

ipcMain.handle(IPC_CHANNELS.GET_THEME_COLORS, () => {
    return themeService.getCurrentThemeColors();
});

ipcMain.on(IPC_CHANNELS.CHANGE_THEME, (_, theme: Themes) => {
    themeService.setCurrentTheme(theme);
    appWindow.updateTheme();
});

// Graph Channels

ipcMain.handle(IPC_CHANNELS.ADD_VERTEX, (_) => {
    return graph.createVertex();
});

ipcMain.handle(IPC_CHANNELS.CLEAR_GRAPH, () => {
    graph.clear();
});

ipcMain.handle(IPC_CHANNELS.REMOVER_VERTEX, (_, id: number) => {
    return graph.removeVertex(id);
});

ipcMain.handle(IPC_CHANNELS.ADD_EDGE, (_, uId: number, vId: number, weight: number, weighted: boolean, directed: boolean) => {
    return graph.connectVertices(uId, vId, weight, weighted, directed);
});

ipcMain.handle(IPC_CHANNELS.REMOVE_EDGE, (_, id: number) => {
    return graph.disconnectVertices(id);
});

// Algorithms

ipcMain.handle(IPC_CHANNELS.RUN_BFS, (_, sourceVertexId: number) => {
    return graph.bfs(sourceVertexId);
});

ipcMain.handle(IPC_CHANNELS.RUN_DFS, (_, sourceVertexId: number) => {
    return graph.dfs(sourceVertexId);
});

ipcMain.handle(IPC_CHANNELS.RUN_DIJKSTRA, (_, sourceVertexId: number, targetVertexId: number) => {
    return graph.dijkstra(sourceVertexId, targetVertexId);
});

ipcMain.handle(IPC_CHANNELS.RUN_KRUSKAL, () => {
    return graph.kruskal();
});

ipcMain.handle(IPC_CHANNELS.RUN_PRIM, (_, sourceVertexId: number) => {
    return graph.prim(sourceVertexId);
});