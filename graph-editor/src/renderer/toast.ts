export class Toast {
    private static container: HTMLDivElement | null = null;

    constructor(message: string, durationMs: number = 3000) {
        if (!Number.isFinite(durationMs) || durationMs <= 0) {
            throw new RangeError('Toast duration must be a positive number of milliseconds.');
        }

        const container = Toast.getContainer();
        const toast = document.createElement('div');
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');
        toast.style.cssText = [
            'min-width: 240px',
            'max-width: min(400px, calc(100vw - 32px))',
            'overflow: hidden',
            'border: 1px solid var(--border-color)',
            'border-radius: 8px',
            'background: var(--surface-color-2)',
            'color: var(--text-color-1)',
            'box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.15)',
            'pointer-events: auto'
        ].join(';');

        const text = document.createElement('div');
        text.textContent = message;
        text.style.cssText = 'padding: 12px 16px; font-size: 14px;';

        const progress = document.createElement('div');
        progress.setAttribute('aria-hidden', 'true');
        progress.style.cssText = [
            'display: block',
            'height: 4px',
            'width: 100%',
            'flex: 0 0 4px',
            'background-color: var(--accent-color)',
            'transform-origin: left center'
        ].join(';');

        toast.append(text, progress);
        container.appendChild(toast);

        progress.animate(
            [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }],
            { duration: durationMs, easing: 'linear', fill: 'forwards' }
        );
        window.setTimeout(() => toast.remove(), durationMs);
    }

    private static getContainer(): HTMLDivElement {
        if (this.container) return this.container;
        if (!document.body) {
            throw new Error('Cannot show a toast before the document body is available.');
        }

        this.container = document.createElement('div');
        this.container.id = 'toast-container';
        this.container.style.cssText = [
            'position: fixed',
            'right: 16px',
            'bottom: 16px',
            'z-index: 1000',
            'display: flex',
            'flex-direction: column',
            'align-items: flex-end',
            'gap: 8px',
            'pointer-events: none'
        ].join(';');
        document.body.appendChild(this.container);
        return this.container;
    }
}
