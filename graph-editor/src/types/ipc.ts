export type Themes = 'light' | 'dark';

export interface ThemeColors {
    titleBarColor: string;
    titleBarSymbolColor: string;
    vertexColor: string;
    vertexBorderColor: string;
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
}

export interface DijkstraResult {
    path: number[];
    totalCost: number;
}

export interface KruskalResult {
    edges: [number, number, number][]; // [0]: edgeId, [1]: vertexId1, [2]: vertexId2
}

export interface Api {
    quit: () => void;
    openGraph: () => Promise<{ canceled: boolean, message?: string, data?: VertexData[] }>
    saveGraph: (vertexRenderingData: {[id: number]: { x: number, y: number, label: string }}) => Promise<SaveFileError>;
    getTheme: () => Promise<Themes>;
    getThemeColors: () => Promise<ThemeColors>;
    changeTheme: (theme: Themes) => void;
    addVertex: () => Promise<number>;
    removeVertex: (id: number) => Promise<boolean>;
    addEdge: (uId: number, vId: number, weight: number, weighted: boolean, directed: boolean) => Promise<number>;
    removeEdge: (id: number) => Promise<boolean>;
    runBfs: (startVertexId: number) => Promise<number[]>;
    runDfs: (startVertexId: number) => Promise<number[]>;
    runDijkstra: (sourceVertexId: number, targetVertexId: number) => Promise<DijkstraResult>;
    runKruskal: () => Promise<KruskalResult>;
    runPrim: (startVertexId: number) => Promise<PrimResult>;
}

export interface PrimResult {
    visitedOrder: number[];
    mstEdges: { u: number; v: number; weight: number }[];
    totalWeight: number;
}