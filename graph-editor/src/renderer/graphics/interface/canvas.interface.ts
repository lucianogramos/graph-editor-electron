import type { Layer } from "./layer.interface";
import { Listener } from "./listener.interface";

export interface Canvas extends Listener {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly draggable: boolean;
    readonly scale: number;

    setWidth(width: number): void;
    setHeight(height: number): void;
    setSize(width: number, height: number): void;
    setDraggable(draggable: boolean): void;
    setPosition(x: number, y: number): void;
    zoomAt(point: { x: number; y: number }, scale: number): void;
    resetZoom(): void;
    addLayer(layer: Layer): void;
    removeLayer(layer: Layer): void;
}