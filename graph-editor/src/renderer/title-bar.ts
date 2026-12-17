import { getCurrentTheme, updateTheme } from "./theme";

export async function titleBarInit() {
    let currentDropdownMenuOpen: HTMLElement | null = null;
    const sidebar = document.getElementById('title-sidebar');
    const sidebarToggle = document.getElementById('title-sidebar-toggle') as HTMLButtonElement | null;
    const sidebarBackdrop = document.getElementById('title-sidebar-backdrop');
    const wideTitleBar = window.matchMedia('(min-width: 40rem)');

    const setDropdownOpen = (menu: HTMLElement, isOpen: boolean) => {
        menu.classList.toggle('flex', isOpen);
        document.querySelector(`[data-dropdown-trigger="${menu.id}"]`)?.setAttribute('aria-expanded', String(isOpen));
    };

    const closeSidebar = () => {
        if (wideTitleBar.matches) return;
        document.body.classList.remove('title-sidebar-open');
        sidebarToggle?.setAttribute('aria-expanded', 'false');
        sidebarToggle?.setAttribute('aria-label', 'Abrir menu');
        sidebar?.setAttribute('aria-hidden', 'true');
        if (currentDropdownMenuOpen) {
            setDropdownOpen(currentDropdownMenuOpen, false);
            currentDropdownMenuOpen = null;
        }
    };

    sidebarToggle?.addEventListener('click', () => {
        const isOpen = document.body.classList.toggle('title-sidebar-open');
        sidebarToggle.setAttribute('aria-expanded', String(isOpen));
        sidebarToggle.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
        sidebar?.setAttribute('aria-hidden', String(!isOpen));
    });

    sidebarBackdrop?.addEventListener('click', closeSidebar);
    window.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closeSidebar();
    });

    if (wideTitleBar.matches) sidebar?.setAttribute('aria-hidden', 'false');
    wideTitleBar.addEventListener('change', (event) => {
        if (event.matches) {
            document.body.classList.remove('title-sidebar-open');
            sidebarToggle?.setAttribute('aria-expanded', 'false');
            sidebarToggle?.setAttribute('aria-label', 'Abrir menu');
            sidebar?.setAttribute('aria-hidden', 'false');
        } else {
            sidebar?.setAttribute('aria-hidden', 'true');
        }
        if (currentDropdownMenuOpen) {
            setDropdownOpen(currentDropdownMenuOpen, false);
            currentDropdownMenuOpen = null;
        }
    });

    document.querySelectorAll<HTMLElement>('[data-dropdown-trigger]').forEach((trigger) => {
        trigger.setAttribute('aria-expanded', 'false');
        trigger.addEventListener('click', (event) => {
            event.stopPropagation();
            const menuId = trigger.getAttribute('data-dropdown-trigger');
            const targetMenu = menuId ? document.getElementById(menuId) : null;
            if (!targetMenu) return;

            if (currentDropdownMenuOpen === targetMenu) {
                setDropdownOpen(targetMenu, false);
                currentDropdownMenuOpen = null;
                return;
            }

            if (currentDropdownMenuOpen) setDropdownOpen(currentDropdownMenuOpen, false);
            currentDropdownMenuOpen = targetMenu;
            setDropdownOpen(targetMenu, true);
        });
    });

    document.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        if (currentDropdownMenuOpen !== null) { 
            setDropdownOpen(currentDropdownMenuOpen, false);
            currentDropdownMenuOpen = null;
        }

        if (target.closest('#title-sidebar .title-bar-dropdown-menu-option, #title-sidebar #toggle-theme-button')) {
            closeSidebar();
        }
    });

    document.querySelectorAll('.title-bar-dropdown-menu').forEach((menu) => {
        menu.addEventListener('click', (e) => {
            const target = e.target as HTMLElement;
            if (target.closest('.title-bar-dropdown-menu-option')) {
                setDropdownOpen(menu as HTMLElement, false);
                currentDropdownMenuOpen = null;
                closeSidebar();
            }
            e.stopPropagation();
        });
    });

    document.getElementById('quit-button')?.addEventListener('click', () => {
        window.api.quit();
    })

    const toggleThemeButton = document.getElementById('toggle-theme-button') as HTMLDivElement;
    const theme = getCurrentTheme();
    toggleThemeButton.setAttribute('data-theme', theme);
    if (theme === 'dark')
        document.body.classList.add('dark');

    toggleThemeButton.addEventListener('click', async () => {
        const currentTheme = toggleThemeButton.getAttribute('data-theme') as ('light' | 'dark');
        let newTheme: 'light' | 'dark';
        if (currentTheme === 'light') {
            newTheme = 'dark';
            document.body.classList.add('dark');
        }
        else {
            newTheme = 'light';
            document.body.classList.remove('dark');
        }

        toggleThemeButton.setAttribute('data-theme', newTheme);
        window.api.changeTheme(newTheme);
        updateTheme();
    });
}
