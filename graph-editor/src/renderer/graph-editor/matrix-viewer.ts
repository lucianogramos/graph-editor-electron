import { Edge } from "./edge";
import { Vertex } from "./vertex";

export class MatrixViewer {
    constructor(private container: HTMLDivElement, private gridToggleBtn: HTMLButtonElement) {
        gridToggleBtn.addEventListener("click", () => {
            const table = container.querySelector("table");
            if (!table) return;

            const gridVisible = gridToggleBtn.getAttribute("aria-pressed") !== "false";
            gridToggleBtn.setAttribute("aria-pressed", gridVisible ? "false" : "true");
            table.classList.toggle("adjacency-matrix-no-grid", gridVisible);
        });
    }

    public renderAdjacencyMatrix(vertices: Vertex[], edges: Edge[]): void {
        if (vertices.length === 0) {
            this.container.replaceChildren();
            return;
        }

        const matrix = this.getMatrixRows(vertices, edges);
        const table = document.createElement("table");
        table.className = "adjacency-matrix-table";
        if (this.gridToggleBtn.getAttribute("aria-pressed") === "false") {
            table.classList.add("adjacency-matrix-no-grid");
        }

        const header = document.createElement("thead");
        const headerRow = document.createElement("tr");
        for (const label of matrix[0]) {
            const th = document.createElement("th");
            th.textContent = label;
            if (label !== "") th.scope = "col";
            headerRow.appendChild(th);
        }
        header.appendChild(headerRow);
        table.appendChild(header);

        const body = document.createElement("tbody");
        for (const rowValues of matrix.slice(1)) {
            const row = document.createElement("tr");
            const rowHeader = document.createElement("th");
            rowHeader.textContent = rowValues[0];
            rowHeader.scope = "row";
            row.appendChild(rowHeader);

            for (let columnIndex = 1; columnIndex < rowValues.length; columnIndex++) {
                const displayValue = rowValues[columnIndex];
                const cell = document.createElement("td");
                cell.textContent = displayValue;
                cell.title = `${rowValues[0]} - ${matrix[0][columnIndex]}: ${displayValue}`;
                row.appendChild(cell);
            }
            body.appendChild(row);
        }
        table.appendChild(body);

        const columnCount = Math.max(vertices.length + 1, 1);
        table.style.minWidth = `${columnCount * 64}px`;
        this.container.replaceChildren(table);
    }

    private getMatrixRows(vertices: Vertex[], edges: Edge[]): string[][] {
        const rows = [["", ...vertices.map(vertex => vertex.getLabel())]];

        for (const rowVertex of vertices) {
            const row = [rowVertex.getLabel()];
            for (const columnVertex of vertices) {
                let value = 0;
                let edgeExists = false;

                for (const edge of edges) {
                    const sourceId = edge.getSourceId();
                    const targetId = edge.getTargetId();
                    const matches = sourceId === rowVertex.getId() && targetId === columnVertex.getId();
                    const matchesUndirected = !edge.isDirected() &&
                        sourceId !== targetId &&
                        sourceId === columnVertex.getId() && targetId === rowVertex.getId();

                    if (matches || matchesUndirected) {
                        edgeExists = true;
                        value += edge.isWeighted() ? edge.getWeight() : 1;
                    }
                }

                row.push(edgeExists ? value.toString() : "N/A");
            }
            rows.push(row);
        }

        return rows;
    }
}