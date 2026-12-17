export type Themes = 'light' | 'dark';

export interface ThemeColors {
    titleBarColor: string;
    titleBarSymbolColor: string;
    vertexColor: string;
    vertexBorderColor: string;
    vertexHighlightColor: string;
    vertexHighlightBorderColor: string;
    edgeColor: string;
    edgeBorderColor: string;
    vertexLabelColor: string;
    edgeWeightColor: string;
    edgeWeightBgColor: string;
}

export interface VertexData {
    id: number;
    adjacencyList: [number, number, number, boolean, boolean][]; // [0]: edgeId, [1]: vertexId, [2]: weight, [3]: weighted, [4]: directed 
    label: string;
    x: number;
    y: number;
}

export interface SaveFileError {
    canceled: boolean;
    message?: string;
    fileName?: string;
}

export interface DijkstraResult {
    path: number[];
    edgeIds: number[];
    totalCost: number;
}

export interface TraversalResult {
    visitedOrder: number[];
    edgeIds: number[];
}

export interface KruskalResult {
    edges: [number, number, number][]; // [0]: edgeId, [1]: vertexId1, [2]: vertexId2
    cost: number;
}

export interface PrimResult {
    visitedOrder: number[];
    mstEdges: { edgeId: number; u: number; v: number; weight: number }[];
    totalWeight: number;
}

export interface Api {
    quit: () => void;
    openGraph: () => Promise<{ canceled: boolean, message?: string, fileName?: string, data?: VertexData[] }>
    saveGraph: (vertexRenderingData: {[id: number]: { x: number, y: number, label: string }}) => Promise<SaveFileError>;
    exportAdjMatrix: (vertexLabels: Record<number, string>) => Promise<SaveFileError>;
    getTheme: () => Promise<Themes>;
    getThemeColors: () => Promise<ThemeColors>;
    changeTheme: (theme: Themes) => void;
    clearGraph: () => Promise<void>;
    addVertex: () => Promise<number>;
    removeVertex: (id: number) => Promise<boolean>;
    addEdge: (uId: number, vId: number, weight: number, weighted: boolean, directed: boolean) => Promise<number>;
    removeEdge: (id: number) => Promise<boolean>;
    runBfs: (sourceVertexId: number) => Promise<TraversalResult>;
    runDfs: (sourceVertexId: number) => Promise<TraversalResult>;
    runDijkstra: (sourceVertexId: number, targetVertexId: number) => Promise<DijkstraResult>;
    runKruskal: () => Promise<KruskalResult>;
    runPrim: (sourceVertexId: number) => Promise<PrimResult>;
}
