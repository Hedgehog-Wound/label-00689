/**
 * 本地存储模块
 */
const Storage = {
    KEYS: {
        DEVICES: 'netplan_devices',
        PROJECTS: 'netplan_projects',
        CURRENT_PROJECT: 'netplan_current_project',
        SETTINGS: 'netplan_settings'
    },

    /**
     * 保存数据到本地存储
     */
    save(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (error) {
            return false;
        }
    },

    /**
     * 从本地存储读取数据
     */
    load(key, defaultValue = null) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : defaultValue;
        } catch (error) {
            return defaultValue;
        }
    },

    /**
     * 删除本地存储数据
     */
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            return false;
        }
    },

    /**
     * 清空所有本地存储
     */
    clear() {
        try {
            Object.values(this.KEYS).forEach(key => {
                localStorage.removeItem(key);
            });
            return true;
        } catch (error) {
            return false;
        }
    },

    /**
     * 获取默认设备列表
     */
    getDefaultDevices() {
        return [
            {
                id: 'wifi_router',
                name: 'WiFi路由器',
                price: 299,
                icon: 'wifi',
                color: '#4A90D9',
                description: '家用无线路由器，支持WiFi6'
            },
            {
                id: 'optical_modem',
                name: '光猫',
                price: 0,
                icon: 'modem',
                color: '#28A745',
                description: '运营商提供的光纤调制解调器'
            },
            {
                id: 'switch_8port',
                name: '8口交换机',
                price: 89,
                icon: 'switch',
                color: '#6C757D',
                description: '8端口千兆交换机'
            },
            {
                id: 'switch_16port',
                name: '16口交换机',
                price: 199,
                icon: 'switch',
                color: '#6C757D',
                description: '16端口千兆交换机'
            },
            {
                id: 'ap',
                name: '无线AP',
                price: 399,
                icon: 'ap',
                color: '#17A2B8',
                description: '企业级无线接入点'
            },
            {
                id: 'ac',
                name: 'AC控制器',
                price: 899,
                icon: 'server',
                color: '#DC3545',
                description: 'AP管理控制器'
            },
            {
                id: 'camera_indoor',
                name: '室内摄像头',
                price: 199,
                icon: 'camera',
                color: '#FFC107',
                description: '1080P室内监控摄像头'
            },
            {
                id: 'camera_outdoor',
                name: '室外摄像头',
                price: 349,
                icon: 'camera',
                color: '#FFC107',
                description: '防水室外监控摄像头'
            },
            {
                id: 'nas',
                name: 'NAS存储',
                price: 1599,
                icon: 'nas',
                color: '#6F42C1',
                description: '网络附属存储设备'
            }
        ];
    },

    /**
     * 获取设备列表（优先从本地存储读取）
     */
    getDevices() {
        const saved = this.load(this.KEYS.DEVICES);
        if (saved && saved.length > 0) {
            return saved;
        }
        // 返回默认设备并保存
        const defaultDevices = this.getDefaultDevices();
        this.saveDevices(defaultDevices);
        return defaultDevices;
    },

    /**
     * 保存设备列表
     */
    saveDevices(devices) {
        return this.save(this.KEYS.DEVICES, devices);
    },

    /**
     * 添加设备
     */
    addDevice(device) {
        const devices = this.getDevices();
        devices.push(device);
        return this.saveDevices(devices);
    },

    /**
     * 更新设备
     */
    updateDevice(deviceId, updates) {
        const devices = this.getDevices();
        const index = devices.findIndex(d => d.id === deviceId);
        if (index !== -1) {
            devices[index] = { ...devices[index], ...updates };
            return this.saveDevices(devices);
        }
        return false;
    },

    /**
     * 删除设备
     */
    deleteDevice(deviceId) {
        const devices = this.getDevices();
        const filtered = devices.filter(d => d.id !== deviceId);
        return this.saveDevices(filtered);
    },

    /**
     * 获取项目列表
     */
    getProjects() {
        return this.load(this.KEYS.PROJECTS, []);
    },

    /**
     * 保存项目
     */
    saveProject(project) {
        const projects = this.getProjects();
        const index = projects.findIndex(p => p.id === project.id);
        if (index !== -1) {
            projects[index] = project;
        } else {
            projects.push(project);
        }
        this.save(this.KEYS.PROJECTS, projects);
        return project;
    },

    /**
     * 删除项目
     */
    deleteProject(projectId) {
        const projects = this.getProjects();
        const filtered = projects.filter(p => p.id !== projectId);
        return this.save(this.KEYS.PROJECTS, filtered);
    },

    /**
     * 获取当前项目
     */
    getCurrentProject() {
        return this.load(this.KEYS.CURRENT_PROJECT, null);
    },

    /**
     * 保存当前项目
     */
    saveCurrentProject(project) {
        return this.save(this.KEYS.CURRENT_PROJECT, project);
    },

    /**
     * 获取设置
     */
    getSettings() {
        return this.load(this.KEYS.SETTINGS, {
            showGrid: true,
            snapToGrid: false,
            showRuler: true,
            gridSize: 20,
            scale: 50
        });
    },

    /**
     * 保存设置
     */
    saveSettings(settings) {
        return this.save(this.KEYS.SETTINGS, settings);
    },

    /**
     * 导出项目数据
     */
    exportProject(project) {
        return JSON.stringify(project, null, 2);
    },

    /**
     * 导入项目数据
     */
    importProject(jsonString) {
        try {
            const project = JSON.parse(jsonString);
            if (!project.id || !project.name) {
                throw new Error('Invalid project format');
            }
            return project;
        } catch (error) {
            return null;
        }
    }
};

// 导出给全局使用
window.Storage = Storage;
