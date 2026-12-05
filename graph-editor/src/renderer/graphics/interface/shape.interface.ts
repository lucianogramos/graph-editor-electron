import { Dispatcher } from "./dispatcher.interface";
import { Listener } from "./listener.interface";
import { Vector2 } from "../vector2";

export interface Shape extends Listener, Dispatcher {
    readonly position: Vector2;
    readonly draggable: boolean;
    readonly listening: boolean;

    setX(x: number): void;
    setY(y: number): void;
    setPosition(position: Vector2): void;
    setDraggable(draggable: boolean): void;
    setListening(listening: boolean): void;
    setOpacity(opacity: number): void;
    setFill(hex: string): void;
    setBorderColor(hex: string): void;
    setBorderWidth(thickness: number): void;
    destroy(): void;
}