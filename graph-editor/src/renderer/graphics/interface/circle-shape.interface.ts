import type { Shape } from "./shape.interface";
import type { Vector2 } from "../vector2";

export interface CircleShape extends Shape {
    readonly radius: number;
    readonly absolutePosition: Vector2;

    setRadius(radius: number): void;
}