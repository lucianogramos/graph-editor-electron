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

ipcMain.handle(IPC_CHANNELS.SAVE_GRAPH, async (event, vertexPositions: {[id: number]: { x: number, y: number }}) => {
    const window = BrowserWindow.fromWebContents(event.sender);

    const result = await dialog.showSaveDialog(window!, {
        title: 'Salvar Grafo',
        defaultPath: app.getPath('documents'),
        filters: [
            { name: 'Arquivos JSON', extensions: ['json'] }
        ]
    });

    // Se o usuário fechou ou cancelou a janela, filePath será undefined
    if (result.canceled || !result.filePath) {
        return { canceled: true };
    }

    const data: { id: number, adjacencyList: [number, number][], x: number, y: number }[] = [];
    const vertices = graph.getVertices();

    for (const v of vertices) {
        const list = v.getAdjacencyList();
        const pos = vertexPositions[v.id];
        data.push({
            id: v.id,
            adjacencyList: list.map(e => [e[0].id, e[1]]),
            x: pos.x,
            y: pos.y
        });
    }

    interface SaveFileError {
        error: boolean;
        data?: NodeJS.ErrnoException;
    }

    const ret = await new Promise<SaveFileError>((resolve, reject) => {
        fileService.writeAsync(result.filePath, JSON.stringify(data), (error) => {
            if (error === null) resolve({ error: false });
            reject({ error: true, data: error });
        });
    });

    if (!ret.error) return { canceled: false };
    return {
        canceled: true,
        message: ret.data!.message
    };
})

// Theme Channels

ipcMain.handle(IPC_CHANNELS.GET_THEME, () => {
    return themeService.getCurrentTheme();
});

ipcMain.handle(IPC_CHANNELS.GET_THEME_COLORS, () => {
    return themeService.getCurrentThemeColors();
})

ipcMain.on(IPC_CHANNELS.CHANGE_THEME, (_, theme: Themes) => {
    themeService.setCurrentTheme(theme);
    appWindow.updateTheme();
});

// Graph Channels

ipcMain.handle(IPC_CHANNELS.ADD_VERTEX, (_, label?: string) => {
    return graph.createVertex(label);
});

ipcMain.handle(IPC_CHANNELS.REMOVER_VERTEX, (_, id: number) => {
    return graph.removeVertex(id);
});

ipcMain.handle(IPC_CHANNELS.ADD_EDGE, (_, uId: number, vId: number, weight: number, directed: boolean) => {
    return graph.connectVertices(uId, vId, weight, directed);
});

ipcMain.handle(IPC_CHANNELS.REMOVE_EDGE, (_, id: number) => {
    return graph.disconnectVertices(id);
});
