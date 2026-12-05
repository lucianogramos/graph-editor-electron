import { Themes } from "./types";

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

export const themeColors: Record<Themes, ThemeColors> = {
    light: {
        titleBarColor: '#FFFFFF',
        titleBarSymbolColor: '#6D28D9',
        vertexColor: '#C4B5FD',
        vertexBorderColor: '#8B5CF6',
        vertexHighlightColor: '#6D28D9',
        vertexHighlightBorderColor: '#5B21B6',
        edgeColor: '#C4B5FD',
        edgeBorderColor: '#C4B5FD',
        vertexLabelColor: '#2E1065',
        edgeWeightColor: '#4C1D95',
        edgeWeightBgColor: '#EDE9FE'
    },
    dark: {
        titleBarColor: '#211C2B',
        titleBarSymbolColor: '#C4B5FD',
        vertexColor: '#F5FBFF',
        vertexBorderColor: '#A78BFA',
        vertexHighlightColor: '#6D28D9',
        vertexHighlightBorderColor: '#4C1D95',
        edgeColor: '#F5FBFF',
        edgeBorderColor: '#F5FBFF',
        vertexLabelColor: '#1D1D1D',
        edgeWeightColor: '#EDE9FE',
        edgeWeightBgColor: '#2A2435'
    }
}