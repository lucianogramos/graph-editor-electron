import * as Graphics from '../graphics/graphics-gateway';
import { CircleShape } from '../graphics/interface/circle-shape.interface';
import { Text } from '../graphics/interface/text.interface';
import { Layer } from '../graphics/interface/layer.interface';
import { getCurrentThemeColors } from '../theme';

export interface VertexEventData {
    vertex: Vertex;
    x?: number;
    y?: number;
}

export class Vertex {
    private observers: Array<(type: string, eventData: VertexEventData) => void> = [];
    private label: string;
    private isDraggable: boolean = false;
    
    private circleShape: CircleShape;
    private textShape: Text;

    private activeInput: HTMLInputElement | null = null;
    private lastClickTime: number = 0;

    private readonly RADIUS = 25;

    constructor(
        private x: number,
        private y: number,
        private id: number,
        private layer: Layer,
        customLabel?: string
    ) {
        this.label = customLabel !== undefined ? customLabel : id.toString();

        this.circleShape = Graphics.createCircle(x, y, this.RADIUS);
        this.textShape = Graphics.createText(x - 15, y - 7, this.label, 14);

        this.updateStyle();

        this.layer.addShape(this.circleShape);
        this.layer.addShape(this.textShape);

        this.bindEvents();
    }

    private bindEvents(): void {
        const handleClick = () => {
            const now = Date.now();
            if (now - this.lastClickTime < 150) return;
            this.lastClickTime = now;
            this.dispatchEvent('CLICK', { vertex: this });
        };

        this.circleShape.on('click', handleClick);
        this.textShape.on('click', handleClick);

        this.circleShape.on('dblclick', () => {
            this.dispatchEvent('DBLCLICK', { vertex: this });
        });

        this.circleShape.on('dragmove', () => {
            const pos = this.circleShape.position;
            if (pos) {
                this.x = pos.x;
                this.y = pos.y;
                this.textShape.setPosition({ x: this.x - 15, y: this.y - 7 });
                
                if (this.activeInput) {
                    this.updateInputPosition(this.activeInput);
                }

                this.dispatchEvent('MOVE', { vertex: this, x: this.x, y: this.y });
            }
        });
    }

    public getId(): number { 
        return this.id; 
    }

    public getX(): number { 
        return this.x; 
    }

    public getY(): number { 
        return this.y; 
    }

    public setPosition(x: number, y: number): void {
        this.x = x;
        this.y = y;
        
        this.circleShape.setPosition({ x, y });
        this.textShape.setPosition({ x: x - 15, y: y - 7 });

        if (this.activeInput) {
            this.updateInputPosition(this.activeInput);
        }

        this.dispatchEvent('MOVE', { vertex: this, x: this.x, y: this.y });
    }

    public getLabel(): string {
        return this.label;
    }

    public setLabel(label: string): void {
        this.label = label;
        this.textShape.setText(label);
        this.layer.batchDraw();
    }

    public setDraggable(draggable: boolean): void {
        this.isDraggable = draggable;
        this.circleShape.setDraggable(draggable);
    }

    public getDraggable(): boolean {
        return this.isDraggable;
    }

    public openInlineEdit(): void {
        if (this.activeInput) return;

        const container = document.getElementById('editor') as HTMLElement || document.body;

        const input = document.createElement('input');
        input.type = 'text';
        input.value = this.label;
        
        input.style.position = 'absolute';
        input.style.zIndex = '1000';
        input.style.width = '50px';
        input.style.height = '24px';
        input.style.textAlign = 'center';
        input.style.fontSize = '14px';
        input.style.fontWeight = 'bold';
        input.style.borderRadius = '4px';
        input.style.border = '2px solid #3b82f6';
        input.style.outline = 'none';
        input.style.backgroundColor = '#ffffff';
        input.style.color = '#000000';

        this.activeInput = input;
        this.updateInputPosition(input);

        container.appendChild(input);
        input.focus();
        input.select();

        const closeInput = (save: boolean) => {
            if (save && input.value.trim() !== '') {
                this.setLabel(input.value.trim());
            }
            if (input.parentNode) {
                input.parentNode.removeChild(input);
            }
            this.activeInput = null;
        };

        input.addEventListener('keydown', (e: KeyboardEvent) => {
            if (e.key === 'Enter') {
                closeInput(true);
            } else if (e.key === 'Escape') {
                closeInput(false);
            }
        });

        input.addEventListener('blur', () => {
            closeInput(true);
        });
    }

    private updateInputPosition(input: HTMLInputElement): void {
        input.style.left = `${this.x - 25}px`;
        input.style.top = `${this.y - 12}px`;
    }

    public addObserver(callback: (type: string, eventData: VertexEventData) => void): void {
        this.observers.push(callback);
    }

    public removeObserver(callback: (type: string, eventData: VertexEventData) => void): void {
        this.observers = this.observers.filter(obs => obs !== callback);
    }

    public dispatchEvent(type: string, eventData: VertexEventData): void {
        for (const callback of this.observers) {
            callback(type, eventData);
        }
    }

    public destroy(): void {
        if (this.activeInput && this.activeInput.parentNode) {
            this.activeInput.parentNode.removeChild(this.activeInput);
            this.activeInput = null;
        }

        this.layer.removeShape(this.circleShape);
        this.circleShape.destroy();
        
        this.layer.removeShape(this.textShape);
        this.textShape.destroy();

    }

    public updateStyle(): void {
        const colors = getCurrentThemeColors();
        this.circleShape.setFill(colors.vertexColor);
        this.circleShape.setBorderColor(colors.vertexBorderColor);
        this.textShape.setFill(colors.vertexLabelColor);
        this.textShape.setFontStyle('bold');
        this.textShape.setTextAlign('center');
        this.textShape.setWidth(30);
    }

    public highlight(active: boolean): void {
        if (active) {
            this.circleShape.setFill('#3b82f6');
            this.circleShape.setBorderColor('#1d4ed8');
            this.textShape.setFill('#ffffff');
        } else {
            this.updateStyle();
        }
        this.layer.batchDraw();
    }
}