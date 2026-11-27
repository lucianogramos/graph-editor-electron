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

export interface SaveFileError {
    canceled: boolean;
    message?: string;
}

export interface Api {
    quit: () => void;
    saveGraph: (vertexPosition: {[id: number]: { x: number, y: number }}) => Promise<SaveFileError>;
    getTheme: () => Promise<Themes>;
    getThemeColors: () => Promise<ThemeColors>;
    changeTheme: (theme: Themes) => void;
    addVertex: (label?: string) => Promise<number>;
    removeVertex: (id: number) => Promise<boolean>;
    addEdge: (uId: number, vId: number, weight: number, directed: boolean) => Promise<number>;
    removeEdge: (id: number) => Promise<boolean>;
}
