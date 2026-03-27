/**
 * 设备管理模块
 */
const DeviceManager = {
    devices: [],
    placedDevices: [],

    /**
     * 初始化设备管理器
     */
    init() {
        this.devices = Storage.getDevices();
        this.placedDevices = [];
        this.renderDeviceList();
        this.bindEvents();
    },

    /**
     * 绑定事件
     */
    bindEvents() {
        // 添加设备按钮
        const addBtn = document.getElementById('btnAddDevice');
        if (addBtn) {
            addBtn.addEventListener('click', () => this.showDeviceModal());
        }

        // 设备表单提交
        const form = document.getElementById('deviceForm');
        if (form) {
            form.addEventListener('submit', (e) => this.handleFormSubmit(e));
        }

        // 关闭弹窗
        const closeBtn = document.getElementById('closeModal');
        const cancelBtn = document.getElementById('cancelModal');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.hideDeviceModal());
        }
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => this.hideDeviceModal());
        }

        // 图标选择
        const iconSelector = document.getElementById('iconSelector');
        if (iconSelector) {
            iconSelector.addEventListener('click', (e) => {
                const option = e.target.closest('.icon-option');
                if (option) {
                    iconSelector.querySelectorAll('.icon-option').forEach(opt => {
                        opt.classList.remove('active');
                    });
                    option.classList.add('active');
                    document.getElementById('deviceIcon').value = option.dataset.icon;
                }
            });
        }
    },

    /**
     * 渲染设备列表
     */
    renderDeviceList() {
        const container = document.getElementById('deviceList');
        if (!container) return;

        if (this.devices.length === 0) {
            container.innerHTML = `
                <div class="device-empty">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="10"/>
                        <line x1="12" y1="8" x2="12" y2="12"/>
                        <line x1="12" y1="16" x2="12.01" y2="16"/>
                    </svg>
                    <p>暂无设备，请点击 + 添加</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.devices.map(device => `
            <div class="device-item" 
                 data-device-id="${device.id}"
                 draggable="true">
                <div class="device-icon" style="background-color: ${device.color}20">
                    <span style="color: ${device.color}">${Utils.getDeviceIcon(device.icon)}</span>
                </div>
                <div class="device-info">
                    <div class="device-name">${device.name}</div>
                    <div class="device-price">单价: <strong>${Utils.formatCurrency(device.price)}</strong></div>
                </div>
                <div class="device-actions">
                    <button class="btn-icon edit" data-action="edit" title="编辑设备">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                    </button>
                    <button class="btn-icon" data-action="delete" title="删除设备">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"/>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                            <line x1="10" y1="11" x2="10" y2="17"/>
                            <line x1="14" y1="11" x2="14" y2="17"/>
                        </svg>
                    </button>
                </div>
            </div>
        `).join('');

        // 绑定设备项事件
        container.querySelectorAll('.device-item').forEach(item => {
            // 拖拽事件
            item.addEventListener('dragstart', (e) => this.handleDragStart(e));
            item.addEventListener('dragend', (e) => this.handleDragEnd(e));

            // 操作按钮事件
            item.querySelectorAll('.device-actions button').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const action = btn.dataset.action;
                    const deviceId = item.dataset.deviceId;
                    if (action === 'edit') {
                        this.editDevice(deviceId);
                    } else if (action === 'delete') {
                        this.deleteDevice(deviceId);
                    }
                });
            });
        });
    },

    /**
     * 处理拖拽开始
     */
    handleDragStart(e) {
        const deviceId = e.target.dataset.deviceId;
        e.dataTransfer.setData('text/plain', deviceId);
        e.dataTransfer.effectAllowed = 'copy';
        e.target.classList.add('dragging');
        
        // 创建拖拽预览图像
        const device = this.getDeviceById(deviceId);
        if (device) {
            const preview = document.createElement('div');
            preview.className = 'drag-preview';
            preview.innerHTML = `
                <div style="
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 40px;
                    height: 40px;
                    background: white;
                    border: 2px solid ${device.color};
                    border-radius: 8px;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                ">
                    <span style="color: ${device.color}">${Utils.getDeviceIcon(device.icon)}</span>
                </div>
            `;
            preview.style.position = 'absolute';
            preview.style.top = '-1000px';
            document.body.appendChild(preview);
            e.dataTransfer.setDragImage(preview, 20, 20);
            setTimeout(() => preview.remove(), 0);
        }
    },

    /**
     * 处理拖拽结束
     */
    handleDragEnd(e) {
        e.target.classList.remove('dragging');
    },

    /**
     * 根据ID获取设备
     */
    getDeviceById(deviceId) {
        return this.devices.find(d => d.id === deviceId);
    },

    /**
     * 显示设备弹窗
     */
    showDeviceModal(device = null) {
        const modal = document.getElementById('deviceModal');
        const title = document.getElementById('modalTitle');
        const form = document.getElementById('deviceForm');
        const iconSelector = document.getElementById('iconSelector');

        // 重置表单
        form.reset();
        
        if (device) {
            // 编辑模式
            title.textContent = '编辑设备';
            document.getElementById('deviceId').value = device.id;
            document.getElementById('deviceName').value = device.name;
            document.getElementById('devicePrice').value = device.price;
            document.getElementById('deviceIcon').value = device.icon;
            document.getElementById('deviceColor').value = device.color;
            document.getElementById('deviceDesc').value = device.description || '';
            
            // 设置选中的图标
            iconSelector.querySelectorAll('.icon-option').forEach(opt => {
                opt.classList.toggle('active', opt.dataset.icon === device.icon);
            });
        } else {
            // 添加模式
            title.textContent = '添加设备';
            document.getElementById('deviceId').value = '';
            document.getElementById('deviceIcon').value = 'wifi';
            document.getElementById('deviceColor').value = '#4A90D9';
            
            // 设置默认图标
            iconSelector.querySelectorAll('.icon-option').forEach(opt => {
                opt.classList.toggle('active', opt.dataset.icon === 'wifi');
            });
        }

        Utils.toggleModal('deviceModal', true);
    },

    /**
     * 隐藏设备弹窗
     */
    hideDeviceModal() {
        Utils.toggleModal('deviceModal', false);
    },

    /**
     * 处理表单提交
     */
    handleFormSubmit(e) {
        e.preventDefault();
        
        const deviceId = document.getElementById('deviceId').value;
        const deviceData = {
            name: document.getElementById('deviceName').value.trim(),
            price: parseFloat(document.getElementById('devicePrice').value) || 0,
            icon: document.getElementById('deviceIcon').value,
            color: document.getElementById('deviceColor').value,
            description: document.getElementById('deviceDesc').value.trim()
        };

        if (!deviceData.name) {
            Utils.showToast('请输入设备名称', 'error');
            return;
        }

        if (deviceId) {
            // 更新设备
            Storage.updateDevice(deviceId, deviceData);
            Utils.showToast('设备已更新', 'success');
        } else {
            // 添加新设备
            const newDevice = {
                id: Utils.generateId(),
                ...deviceData
            };
            Storage.addDevice(newDevice);
            Utils.showToast('设备已添加', 'success');
        }

        // 刷新设备列表
        this.devices = Storage.getDevices();
        this.renderDeviceList();
        this.hideDeviceModal();
    },

    /**
     * 编辑设备
     */
    editDevice(deviceId) {
        const device = this.getDeviceById(deviceId);
        if (device) {
            this.showDeviceModal(device);
        }
    },

    /**
     * 删除设备（若该设备已在画布上使用则禁止删除）
     */
    async deleteDevice(deviceId) {
        const device = this.getDeviceById(deviceId);
        if (!device) return;

        const isUsed = this.placedDevices.some(p => p.deviceId === deviceId);
        if (isUsed) {
            Utils.showToast(`「${device.name}」已在方案中使用，无法删除。请先从画布上移除后再删除。`, 'error');
            return;
        }

        const confirmed = await Utils.confirm(`确定要删除设备 "${device.name}" 吗？`);
        if (confirmed) {
            Storage.deleteDevice(deviceId);
            this.devices = Storage.getDevices();
            this.renderDeviceList();
            Utils.showToast('设备已删除', 'success');
        }
    },

    /**
     * 添加已放置的设备
     */
    addPlacedDevice(deviceId, x, y) {
        const device = this.getDeviceById(deviceId);
        if (!device) return null;

        const placedDevice = {
            id: Utils.generateId(),
            deviceId: device.id,
            name: device.name,
            price: device.price,
            icon: device.icon,
            color: device.color,
            x: x,
            y: y
        };

        this.placedDevices.push(placedDevice);
        this.renderPlacedDevice(placedDevice);
        this.updateStatistics();
        
        return placedDevice;
    },

    /**
     * 渲染已放置的设备
     */
    renderPlacedDevice(placedDevice) {
        const layer = document.getElementById('deviceLayer');
        if (!layer) return;

        const element = document.createElement('div');
        element.className = 'placed-device';
        element.dataset.placedId = placedDevice.id;
        element.style.left = `${placedDevice.x}px`;
        element.style.top = `${placedDevice.y}px`;

        element.innerHTML = `
            <div class="placed-device-icon" style="border-color: ${placedDevice.color}">
                <span style="color: ${placedDevice.color}">${Utils.getDeviceIcon(placedDevice.icon)}</span>
            </div>
            <span class="placed-device-label">${placedDevice.name}</span>
            <button class="placed-device-delete" title="删除">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"/>
                    <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
            </button>
        `;

        // 绑定拖拽移动事件
        this.bindPlacedDeviceEvents(element, placedDevice);

        layer.appendChild(element);
    },

    /**
     * 绑定已放置设备的事件
     */
    bindPlacedDeviceEvents(element, placedDevice) {
        let isDragging = false;
        let startX, startY, offsetX, offsetY;

        // 鼠标按下
        element.addEventListener('mousedown', (e) => {
            if (e.target.closest('.placed-device-delete')) return;
            
            isDragging = true;
            element.classList.add('selected');
            
            const rect = element.getBoundingClientRect();
            offsetX = e.clientX - rect.left;
            offsetY = e.clientY - rect.top;
            
            startX = placedDevice.x;
            startY = placedDevice.y;
        });

        // 鼠标移动
        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;

            const layer = document.getElementById('deviceLayer');
            const layerRect = layer.getBoundingClientRect();
            
            let newX = e.clientX - layerRect.left - offsetX;
            let newY = e.clientY - layerRect.top - offsetY;

            // 网格吸附
            if (App.settings.snapToGrid) {
                const gridSize = App.settings.gridSize;
                newX = Utils.snapToGrid(newX, gridSize);
                newY = Utils.snapToGrid(newY, gridSize);
            }

            // 限制边界：使用画布实际尺寸，设备图标 40x40，标签约 20px 高
            const canvasWidth = CanvasManager.width || 1200;
            const canvasHeight = CanvasManager.height || 800;
            const deviceIconSize = 40;
            const deviceLabelHeight = 20;
            
            newX = Utils.clamp(newX, 0, canvasWidth - deviceIconSize);
            newY = Utils.clamp(newY, 0, canvasHeight - deviceIconSize - deviceLabelHeight);

            element.style.left = `${newX}px`;
            element.style.top = `${newY}px`;
            
            placedDevice.x = newX;
            placedDevice.y = newY;
        });

        // 鼠标释放
        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                element.classList.remove('selected');
            }
        });

        // 删除按钮
        const deleteBtn = element.querySelector('.placed-device-delete');
        deleteBtn.addEventListener('click', () => {
            this.removePlacedDevice(placedDevice.id);
        });
    },

    /**
     * 移除已放置的设备
     */
    removePlacedDevice(placedId) {
        const index = this.placedDevices.findIndex(d => d.id === placedId);
        if (index !== -1) {
            this.placedDevices.splice(index, 1);
        }

        const element = document.querySelector(`[data-placed-id="${placedId}"]`);
        if (element) {
            element.remove();
        }

        this.updateStatistics();
    },

    /**
     * 清空所有已放置的设备
     */
    clearPlacedDevices() {
        this.placedDevices = [];
        const layer = document.getElementById('deviceLayer');
        if (layer) {
            layer.innerHTML = '';
        }
        this.updateStatistics();
    },

    /**
     * 更新统计信息
     */
    updateStatistics() {
        // 统计数据
        const totalDevices = this.placedDevices.length;
        const deviceTypeMap = {};
        let totalCost = 0;

        this.placedDevices.forEach(device => {
            if (!deviceTypeMap[device.deviceId]) {
                deviceTypeMap[device.deviceId] = {
                    device: device,
                    count: 0,
                    subtotal: 0
                };
            }
            deviceTypeMap[device.deviceId].count++;
            deviceTypeMap[device.deviceId].subtotal += device.price;
            totalCost += device.price;
        });

        // 更新UI
        document.getElementById('totalDevices').textContent = totalDevices;
        document.getElementById('deviceTypes').textContent = Object.keys(deviceTypeMap).length;
        document.getElementById('totalCost').textContent = Utils.formatCurrency(totalCost);

        // 更新设备汇总
        const summaryContainer = document.getElementById('deviceSummary');
        if (summaryContainer) {
            if (Object.keys(deviceTypeMap).length === 0) {
                summaryContainer.innerHTML = '<span class="footer-empty">请将设备拖拽到画布中</span>';
            } else {
                summaryContainer.innerHTML = Object.values(deviceTypeMap).map(item => `
                    <div class="device-summary-item">
                        <span class="device-summary-icon" style="background: ${item.device.color}20; color: ${item.device.color}">
                            ${Utils.getDeviceIcon(item.device.icon)}
                        </span>
                        <span class="device-summary-name">${item.device.name}</span>
                        <span class="device-summary-count">×${item.count}</span>
                        <span class="device-summary-price">${Utils.formatCurrency(item.subtotal)}</span>
                    </div>
                `).join('');
            }
        }
    },

    /**
     * 获取设备统计数据（用于导出）
     */
    getStatistics() {
        const deviceTypeMap = {};
        let totalCost = 0;

        this.placedDevices.forEach(device => {
            if (!deviceTypeMap[device.deviceId]) {
                deviceTypeMap[device.deviceId] = {
                    name: device.name,
                    price: device.price,
                    count: 0,
                    subtotal: 0
                };
            }
            deviceTypeMap[device.deviceId].count++;
            deviceTypeMap[device.deviceId].subtotal += device.price;
            totalCost += device.price;
        });

        return {
            totalDevices: this.placedDevices.length,
            deviceTypes: Object.keys(deviceTypeMap).length,
            totalCost: totalCost,
            items: Object.values(deviceTypeMap)
        };
    },

    /**
     * 导出已放置设备数据
     */
    exportPlacedDevices() {
        return Utils.deepClone(this.placedDevices);
    },

    /**
     * 导入已放置设备数据
     */
    importPlacedDevices(devices) {
        this.clearPlacedDevices();
        devices.forEach(device => {
            this.placedDevices.push(device);
            this.renderPlacedDevice(device);
        });
        this.updateStatistics();
    }
};

// 导出给全局使用
window.DeviceManager = DeviceManager;
