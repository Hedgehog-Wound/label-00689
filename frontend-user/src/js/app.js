/**
 * 应用主模块
 */
const App = {
    settings: {
        showGrid: true,
        snapToGrid: false,
        showRuler: true,
        gridSize: 20,
        scale: 50
    },

    /**
     * 初始化应用
     */
    init() {
        this.loadSettings();

        DeviceManager.init();
        DrawingTools.init();
        CanvasManager.init();

        this.bindEvents();

        const project = Storage.getCurrentProject();
        if (project) this.loadProjectData(project);
    },

    /**
     * 将已保存的项目数据应用到页面（用于刷新后恢复）
     */
    loadProjectData(project) {
        if (!project) return;

        const nameEl = document.getElementById('projectName');
        if (nameEl) nameEl.value = project.name || '未命名方案';

        if (project.settings) {
            this.settings = { ...this.settings, ...project.settings };
            this.loadSettings();
        }

        if (project.canvas) CanvasManager.importState(project.canvas);
        if (project.shapes) DrawingTools.importShapes(project.shapes);
        if (project.devices && project.devices.length) DeviceManager.importPlacedDevices(project.devices);

        CanvasManager.redraw();
    },

    /**
     * 加载设置
     */
    loadSettings() {
        const saved = Storage.getSettings();
        this.settings = { ...this.settings, ...saved };

        // 更新UI
        document.getElementById('showGrid').checked = this.settings.showGrid;
        document.getElementById('snapToGrid').checked = this.settings.snapToGrid;
        document.getElementById('showRuler').checked = this.settings.showRuler;
        document.getElementById('gridSize').value = this.settings.gridSize;
        document.getElementById('scale').value = this.settings.scale;
    },

    /**
     * 保存设置
     */
    saveSettings() {
        Storage.saveSettings(this.settings);
    },

    /**
     * 绑定全局事件
     */
    bindEvents() {
        // 项目名称变化
        const projectName = document.getElementById('projectName');
        if (projectName) {
            projectName.addEventListener('change', () => {
                this.autoSave();
            });
        }

        // 清空按钮
        document.getElementById('btnClear')?.addEventListener('click', () => {
            this.clearProject();
        });

        // 保存按钮
        document.getElementById('btnSave')?.addEventListener('click', () => {
            this.saveProject();
        });

        // 导出按钮
        document.getElementById('btnExportWord')?.addEventListener('click', () => {
            ExportManager.exportToWord();
        });
        
        // 导出PNG按钮
        document.getElementById('btnExportPNG')?.addEventListener('click', () => {
            ExportManager.exportToPNG();
        });

        // 页面关闭前保存
        window.addEventListener('beforeunload', (e) => {
            this.autoSave();
        });

        // 设置变化时保存
        ['showGrid', 'snapToGrid', 'showRuler', 'gridSize', 'scale'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('change', () => {
                    this.saveSettings();
                });
            }
        });
    },

    /**
     * 获取项目数据
     */
    getProjectData() {
        return {
            id: Utils.generateId(),
            name: document.getElementById('projectName').value || '未命名方案',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            canvas: CanvasManager.exportState(),
            shapes: DrawingTools.exportShapes(),
            devices: DeviceManager.exportPlacedDevices(),
            settings: this.settings
        };
    },

    /**
     * 保存项目
     */
    saveProject() {
        const project = this.getProjectData();
        Storage.saveCurrentProject(project);
        Storage.saveProject(project);
        Utils.showToast('方案已保存', 'success');
    },

    /**
     * 自动保存
     */
    autoSave: Utils.debounce(function() {
        const project = App.getProjectData();
        Storage.saveCurrentProject(project);
    }, 1000),

    /**
     * 清空项目
     */
    async clearProject() {
        const confirmed = await Utils.confirm('确定要清空当前方案吗？此操作不可撤销。');
        if (confirmed) {
            // 清空画布
            DrawingTools.clearAll();
            DeviceManager.clearPlacedDevices();
            
            // 重置项目名称
            document.getElementById('projectName').value = '未命名方案';
            
            // 清除当前项目缓存
            Storage.remove(Storage.KEYS.CURRENT_PROJECT);
            
            Utils.showToast('方案已清空', 'success');
        }
    },

    /**
     * 新建项目
     */
    newProject() {
        this.clearProject();
    }
};

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});

// 导出给全局使用
window.App = App;
