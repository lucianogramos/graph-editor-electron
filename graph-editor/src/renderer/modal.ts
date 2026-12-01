interface ModalProps {
    container: HTMLElement;
    width: number;
    height: number;
    title: string;
    text: string;
}

interface CreateModalProps {
    width: number;
    height: number;
    title: string;
    text: string;
}

export class Modal {
    constructor(props: ModalProps) {
        const modal = this.createModal({ ...props });
        props.container.appendChild(modal);
    }

    private createModal(props: CreateModalProps): HTMLDivElement {
        const { title, text } = props;

        const modalContainer = document.createElement('div');
        modalContainer.classList.add(
            'absolute', 'min-w-100', 'left-[50%]', '-translate-x-[50%]', 'top-[50%]', '-translate-y-[50%]', 
            'bg-surface-2', 'border', 'border-border-color', 'rounded-lg'
        );

        const header = document.createElement('div');
        header.classList.add('px-4', 'py-2', 'text-sm', 'font-semi-bold');
        header.innerText = title;

        const body = document.createElement('div');
        body.classList.add('px-4', 'pb-2', 'text-sm');
        body.innerText = text;

        const buttonsContainer = document.createElement('div');
        buttonsContainer.classList.add('w-full', 'flex');

        const cancelButton = document.createElement('button');
        cancelButton.classList.add(
            'px-4', 'py-2', 'text-sm', 'border-t', 'border-r', 'border-border-color', 'rounded-bl-lg',
            'hover:bg-surface-3', 'active:bg-surface-4', 'grow'
        );
        cancelButton.innerText = 'Cancelar';

        const confirmButton = document.createElement('button');
        confirmButton.classList.add(
            'px-4', 'py-2', 'text-sm', 'border-t', 'border-border-color', 'rounded-br-lg',
            'hover:bg-surface-3', 'active:bg-surface-4', 'grow'
        );
        confirmButton.innerText = 'Confirmar';

        buttonsContainer.append(cancelButton, confirmButton);

        modalContainer.append(header, body, buttonsContainer);

        return modalContainer;
    }
}
