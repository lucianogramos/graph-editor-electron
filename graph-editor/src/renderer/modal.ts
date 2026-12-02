interface ModalAction {
    label: string;
    onClick: () => void | Promise<void>;
}

interface ModalProps {
    container: HTMLElement;
    title: string;
    text: string;
    actions: ModalAction[];
}

export class Modal {
    constructor(props: ModalProps) {
        props.container.appendChild(this.createModal(props));
    }

    private createModal(props: ModalProps): HTMLDivElement {
        const overlay = document.createElement('div');
        overlay.setAttribute('role', 'presentation');
        overlay.style.cssText = [
            'position: fixed',
            'inset: 0',
            'z-index: 1000',
            'display: flex',
            'align-items: center',
            'justify-content: center',
            'padding: 16px',
            'background: rgb(0 0 0 / 0.4)'
        ].join(';');

        const modal = document.createElement('div');
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'modal-title');
        modal.style.cssText = [
            'width: min(400px, 100%)',
            'overflow: hidden',
            'border: 1px solid var(--border-color)',
            'border-radius: 8px',
            'background: var(--surface-color-2)',
            'color: var(--text-color-1)',
            'box-shadow: 0 10px 25px rgb(0 0 0 / 0.2)'
        ].join(';');

        const header = document.createElement('div');
        header.id = 'modal-title';
        header.classList.add('px-4', 'py-2', 'text-sm', 'font-semibold');
        header.textContent = props.title;

        const body = document.createElement('div');
        body.classList.add('px-4', 'pb-4', 'text-sm');
        body.textContent = props.text;

        const buttonsContainer = document.createElement('div');
        buttonsContainer.classList.add('w-full', 'flex', 'border-t', 'border-border-color');

        props.actions.forEach((action, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.classList.add('px-3', 'py-2', 'text-sm', 'grow', 'hover:bg-surface-3', 'active:bg-surface-4');
            if (index < props.actions.length - 1) {
                button.classList.add('border-r', 'border-border-color');
            }
            button.textContent = action.label;
            button.addEventListener('click', () => {
                overlay.remove();
                void action.onClick();
            });
            buttonsContainer.appendChild(button);
        });

        modal.append(header, body, buttonsContainer);
        overlay.appendChild(modal);
        overlay.addEventListener('click', (event) => {
            if (event.target === overlay) overlay.remove();
        });

        return overlay;
    }
}
