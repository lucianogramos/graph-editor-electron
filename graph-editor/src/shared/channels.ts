const prefix = 'graph-editor'

function createChannel(channel: string) {
    return `${prefix}:${channel}`;
}

export const IPC_CHANNELS = {
    QUIT: createChannel('quit'),
    OPEN_GRAPH: createChannel('open-graph'),
    SAVE_GRAPH: createChannel('save-graph'),
    EXPORT_ADJ_MATRIX: createChannel('export-adj-matrix'),
    GET_THEME: createChannel('get-theme'),
    GET_THEME_COLORS: createChannel('get-theme-colors'),
    CHANGE_THEME: createChannel('change-theme'),
    ADD_VERTEX: createChannel('add-vertex'),
    CLEAR_GRAPH: createChannel('clear-graph'),
    REMOVER_VERTEX: createChannel('remove-vertex'),
    ADD_EDGE: createChannel('add-edge'),
    REMOVE_EDGE: createChannel('remove-edge'),
    RUN_BFS: createChannel('run-bfs'),
    RUN_DFS: createChannel('run-dfs'),
    RUN_DIJKSTRA: createChannel('run-dijkstra'),
    RUN_KRUSKAL: createChannel('run-kruskal'),
    RUN_PRIM: createChannel('run-prim')
} as const;
