import { BrowserWindow, shell } from "electron";
import { themeService } from "./components/themes/theme-gateway";
import path from "node:path";

export class AppWindow {
    private readonly preloadFilePath = '../preload/preload.js';
    private readonly indexFilePath = '../renderer/new_index.html';
    private readonly iconFilePath = '../../assets/icon.png'
    private mainWindow: BrowserWindow | null = null;

    public createWindow(width = 800, height = 800, min_width = 480, min_height = 270): void {
        const currentThemeColors = themeService.getCurrentThemeColors();

        this.mainWindow = new BrowserWindow({
                width: width,
                height: height,
                minWidth: min_width,
                minHeight: min_height,
                titleBarStyle: 'hidden',
                titleBarOverlay: {
                    color: currentThemeColors.titleBarColor,
                    symbolColor: currentThemeColors.titleBarSymbolColor,
                    height: 35
                },
                webPreferences: {
                    preload: path.join(__dirname, this.preloadFilePath),
                    contextIsolation: true,
                    nodeIntegration: false,
                },
                icon: path.join(__dirname, this.iconFilePath)
        });

        this.mainWindow.webContents.setWindowOpenHandler(({ url }) => {
            try {
                const externalUrl = new URL(url);
                if (externalUrl.protocol === 'https:') {
                    void shell.openExternal(externalUrl.toString()).catch((error: unknown) => {
                        console.error('Não foi possível abrir o link externo:', error);
                    });
                }
            } catch (error) {
                console.error('Link externo inválido:', error);
            }

            return { action: 'deny' };
        });

        this.mainWindow.loadFile(path.join(__dirname, this.indexFilePath));
    }

    public updateTheme() {
        if (this.mainWindow === null) return;
        
        const themeColors = themeService.getCurrentThemeColors();
        this.mainWindow.setTitleBarOverlay({
            color: themeColors.titleBarColor,
            symbolColor: themeColors.titleBarSymbolColor
        });
    }
}
