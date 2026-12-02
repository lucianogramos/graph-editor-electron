import { contextBridge, ipcRenderer } from 'electron';
import { Api } from '../types/ipc';
import { IPC_CHANNELS } from '../shared/channels';

const api: Api = {
    quit: () => ipcRenderer.send(IPC_CHANNELS.QUIT),
    openGraph: () => ipcRenderer.invoke(IPC_CHANNELS.OPEN_GRAPH),
    saveGraph: (vertexRenderingData) => ipcRenderer.invoke(IPC_CHANNELS.SAVE_GRAPH, vertexRenderingData),
    exportAdjMatrix: (vertexLabels) => ipcRenderer.invoke(IPC_CHANNELS.EXPORT_ADJ_MATRIX, vertexLabels),
    getTheme: () => ipcRenderer.invoke(IPC_CHANNELS.GET_THEME),
    getThemeColors: () => ipcRenderer.invoke(IPC_CHANNELS.GET_THEME_COLORS),
    changeTheme: (theme) => ipcRenderer.send(IPC_CHANNELS.CHANGE_THEME, theme),
    clearGraph: () => ipcRenderer.invoke(IPC_CHANNELS.CLEAR_GRAPH),
    addVertex: () => ipcRenderer.invoke(IPC_CHANNELS.ADD_VERTEX),
    removeVertex: (id) => ipcRenderer.invoke(IPC_CHANNELS.REMOVER_VERTEX, id),
    addEdge: (uId, vId, weight, weighted, directed) => ipcRenderer.invoke(IPC_CHANNELS.ADD_EDGE, uId, vId, weight, weighted, directed),
    removeEdge: (id) => ipcRenderer.invoke(IPC_CHANNELS.REMOVE_EDGE, id),
    runBfs: (sourceVertexId) => ipcRenderer.invoke(IPC_CHANNELS.RUN_BFS, sourceVertexId),
    runDfs: (sourceVertexId) => ipcRenderer.invoke(IPC_CHANNELS.RUN_DFS, sourceVertexId),
    runDijkstra: (sourceVertexId, targetVertexId) => ipcRenderer.invoke(IPC_CHANNELS.RUN_DIJKSTRA, sourceVertexId, targetVertexId),
    runKruskal: () => ipcRenderer.invoke(IPC_CHANNELS.RUN_KRUSKAL),
    runPrim: (sourceVertexId) => ipcRenderer.invoke(IPC_CHANNELS.RUN_PRIM, sourceVertexId)
};

contextBridge.exposeInMainWorld('api', api);
