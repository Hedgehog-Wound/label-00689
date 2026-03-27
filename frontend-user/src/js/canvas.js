/**
 * 画布管理模块
 */
const CanvasManager = {
    canvas: null,
    ctx: null,
    wrapper: null,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    width: 1500,
    height: 800,
    rulerOffset: 30,

    /**
     * 初始化画布
     */
    init() {
        this.canvas = document.getElementById('mainCanvas');
        this.wrapper = document.getElementById('canvasWrapper');
        
        if (!this.canvas || !this.wrapper) return;

        this.ctx = this.canvas.getContext('2d');
        
        this.resize();
        this.bindEvents();
        this.renderRulers();
        this.updateScaleIndicator();
        this.redraw();
    },

    /**
     * 根据当前画布尺寸刷新 DOM 与重绘（窗口缩放时画布尺寸不变，仅刷新布局）
     */
    resize() {
        if (!this.canvas || !this.wrapper) return;

        // 画布尺寸不随窗口变化，仅保持当前 this.width / this.height（由 init 或 importState 确定）
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.canvas.style.marginLeft = `${this.rulerOffset}px`;
        this.canvas.style.marginTop = `${this.rulerOffset}px`;

        this.wrapper.style.width = '';
        this.wrapper.style.height = '';

        this.renderRulers();
        this.updateScaleIndicator();
        this.redraw();
    },

    /**
     * 绑定事件
     */
    bindEvents() {
        // 鼠标事件
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        this.canvas.addEventListener('mouseleave', (e) => this.handleMouseUp(e));

        // 滚轮缩放
        this.canvas.addEventListener('wheel', (e) => this.handleWheel(e));

        // 拖放设备
        this.canvas.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.canvas.addEventListener('drop', (e) => this.handleDrop(e));

        // 键盘事件
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));

        // 缩放按钮
        document.getElementById('zoomIn')?.addEventListener('click', () => this.zoomIn());
        document.getElementById('zoomOut')?.addEventListener('click', () => this.zoomOut());
        document.getElementById('zoomReset')?.addEventListener('click', () => this.zoomReset());

        // 窗口大小变化
        window.addEventListener('resize', Utils.debounce(() => this.resize(), 200));

        // 设置变化
        this.bindSettingsEvents();
    },

    /**
     * 绑定设置事件
     */
    bindSettingsEvents() {
        // 显示网格
        const showGrid = document.getElementById('showGrid');
        if (showGrid) {
            showGrid.addEventListener('change', (e) => {
                App.settings.showGrid = e.target.checked;
                this.redraw();
            });
        }

        // 吸附网格：勾选时重绘，使网格上的吸附点显示/隐藏
        const snapToGrid = document.getElementById('snapToGrid');
        if (snapToGrid) {
            snapToGrid.addEventListener('change', (e) => {
                App.settings.snapToGrid = e.target.checked;
                this.redraw();
            });
        }

        // 显示标尺
        const showRuler = document.getElementById('showRuler');
        if (showRuler) {
            showRuler.addEventListener('change', (e) => {
                App.settings.showRuler = e.target.checked;
                this.renderRulers();
            });
        }

        // 网格大小
        const gridSize = document.getElementById('gridSize');
        if (gridSize) {
            gridSize.addEventListener('change', (e) => {
                App.settings.gridSize = parseInt(e.target.value);
                this.renderRulers();
                this.redraw();
            });
        }

        // 比例尺
        const scale = document.getElementById('scale');
        if (scale) {
            scale.addEventListener('change', (e) => {
                App.settings.scale = parseInt(e.target.value);
                this.renderRulers();
                this.updateScaleIndicator();
                this.redraw();
            });
        }
    },

    /**
     * 获取鼠标在画布上的位置
     */
    getMousePos(e) {
        const rect = this.canvas.getBoundingClientRect();
        let x = (e.clientX - rect.left) / this.zoom;
        let y = (e.clientY - rect.top) / this.zoom;

        // 网格吸附
        if (App.settings.snapToGrid) {
            x = Utils.snapToGrid(x, App.settings.gridSize);
            y = Utils.snapToGrid(y, App.settings.gridSize);
        }

        return { x, y };
    },

    /**
     * 处理鼠标按下
     */
    handleMouseDown(e) {
        const pos = this.getMousePos(e);
        DrawingTools.startDrawing(pos.x, pos.y);
    },

    /**
     * 处理鼠标移动
     */
    handleMouseMove(e) {
        const pos = this.getMousePos(e);
        DrawingTools.drawing(pos.x, pos.y);
    },

    /**
     * 处理鼠标释放
     */
    handleMouseUp(e) {
        const pos = this.getMousePos(e);
        DrawingTools.endDrawing(pos.x, pos.y);
    },

    /**
     * 处理滚轮事件
     */
    handleWheel(e) {
        if (e.ctrlKey) {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.1 : 0.1;
            this.setZoom(this.zoom + delta);
        }
    },

    /**
     * 处理拖放悬停
     */
    handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
    },

    /**
     * 处理拖放
     */
    handleDrop(e) {
        e.preventDefault();
        
        const deviceId = e.dataTransfer.getData('text/plain');
        if (!deviceId) return;

        const pos = this.getMousePos(e);
        
        // 将坐标转换为相对于设备层的坐标（设备层从 rulerOffset 开始）
        let deviceX = pos.x - this.rulerOffset;
        let deviceY = pos.y - this.rulerOffset;
        
        // 边界检查：确保设备不会超出画布
        const deviceIconSize = 40;
        const deviceLabelHeight = 20;
        deviceX = Utils.clamp(deviceX, 0, this.width - deviceIconSize);
        deviceY = Utils.clamp(deviceY, 0, this.height - deviceIconSize - deviceLabelHeight);
        
        // 添加设备到画布
        DeviceManager.addPlacedDevice(deviceId, deviceX, deviceY);
        
        Utils.showToast('设备已添加到画布', 'success');
    },

    /**
     * 处理键盘事件
     */
    handleKeyDown(e) {
        // 删除键删除选中的形状
        if (e.key === 'Delete' || e.key === 'Backspace') {
            if (DrawingTools.selectedShape && !document.activeElement.matches('input, textarea')) {
                e.preventDefault();
                DrawingTools.deleteSelected();
            }
        }

        // Esc取消当前操作
        if (e.key === 'Escape') {
            DrawingTools.setTool('select');
        }

        // 快捷键
        if (e.ctrlKey || e.metaKey) {
            switch (e.key) {
                case 's':
                    e.preventDefault();
                    App.saveProject();
                    break;
                case 'z':
                    e.preventDefault();
                    // TODO: 撤销功能
                    break;
            }
        }
    },

    /**
     * 放大
     */
    zoomIn() {
        this.setZoom(this.zoom + 0.1);
    },

    /**
     * 缩小
     */
    zoomOut() {
        this.setZoom(this.zoom - 0.1);
    },

    /**
     * 重置缩放
     */
    zoomReset() {
        this.setZoom(1);
    },

    /**
     * 设置缩放级别
     */
    setZoom(zoom) {
        this.zoom = Utils.clamp(zoom, 0.25, 3);
        
        this.canvas.style.transform = `scale(${this.zoom})`;
        this.canvas.style.transformOrigin = 'top left';

        document.getElementById('zoomLevel').textContent = `${Math.round(this.zoom * 100)}%`;

        this.renderRulers();
    },

    /**
     * 渲染标尺
     */
    renderRulers() {
        const horizontalRuler = document.getElementById('rulerHorizontal');
        const verticalRuler = document.getElementById('rulerVertical');
        
        if (!horizontalRuler || !verticalRuler) return;
        
        // 先清空标尺内容，避免重复
        horizontalRuler.innerHTML = '';
        verticalRuler.innerHTML = '';
        
        if (!App.settings.showRuler) {
            horizontalRuler.style.display = 'none';
            verticalRuler.style.display = 'none';
            return;
        }

        horizontalRuler.style.display = 'block';
        verticalRuler.style.display = 'block';

        // 水平/垂直标尺固定为画布尺寸×缩放，窗口缩放不改画布尺寸，故标尺展示固定
        horizontalRuler.style.width = `${this.width * this.zoom}px`;
        horizontalRuler.style.right = 'auto';
        verticalRuler.style.height = `${this.height * this.zoom}px`;
        verticalRuler.style.bottom = 'auto';

        const gridSize = App.settings.gridSize;
        const scale = App.settings.scale;
        const majorInterval = gridSize * 5;

        // 水平标尺
        let hRulerHTML = '';
        // 使用 Set 来跟踪已添加的标签位置，避免重复
        const addedLabels = new Set();
        
        for (let x = 0; x <= this.width; x += gridSize) {
            const isMajor = x % majorInterval === 0;
            const tickClass = isMajor ? 'ruler-tick major' : 'ruler-tick minor';
            const leftPos = x * this.zoom;
            hRulerHTML += `<div class="${tickClass}" style="left: ${leftPos}px; height: ${isMajor ? 12 : 6}px;"></div>`;
            
            if (isMajor && x > 0) {
                const meters = Math.round(x / scale);
                const labelKey = `h_${meters}`;
                // 只有当标签未添加过时才添加
                if (!addedLabels.has(labelKey)) {
                    hRulerHTML += `<div class="ruler-mark" style="left: ${leftPos}px;">${meters}m</div>`;
                    addedLabels.add(labelKey);
                }
            }
        }
        horizontalRuler.innerHTML = hRulerHTML;

        // 垂直标尺
        let vRulerHTML = '';
        addedLabels.clear(); // 清空用于垂直标尺
        
        for (let y = 0; y <= this.height; y += gridSize) {
            const isMajor = y % majorInterval === 0;
            const tickClass = isMajor ? 'ruler-tick major' : 'ruler-tick minor';
            const topPos = y * this.zoom;
            vRulerHTML += `<div class="${tickClass}" style="top: ${topPos}px; width: ${isMajor ? 12 : 6}px;"></div>`;
            
            if (isMajor && y > 0) {
                const meters = Math.round(y / scale);
                const labelKey = `v_${meters}`;
                // 只有当标签未添加过时才添加
                if (!addedLabels.has(labelKey)) {
                    vRulerHTML += `<div class="ruler-mark" style="top: ${topPos}px;">${meters}m</div>`;
                    addedLabels.add(labelKey);
                }
            }
        }
        verticalRuler.innerHTML = vRulerHTML;
    },

    /**
     * 更新比例尺指示器
     */
    updateScaleIndicator() {
        const indicator = document.getElementById('scaleIndicator');
        if (!indicator) return;

        const scale = App.settings.scale;
        const barWidth = scale; // 1米对应的像素数
        
        const bar = indicator.querySelector('.scale-bar');
        const text = indicator.querySelector('.scale-text');
        
        if (bar) bar.style.width = `${barWidth}px`;
        if (text) text.textContent = '1m';
    },

    /**
     * 重绘画布
     */
    redraw() {
        if (!this.ctx) return;

        // 清空画布
        this.ctx.clearRect(0, 0, this.width, this.height);

        // 绘制背景
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.fillRect(0, 0, this.width, this.height);

        // 绘制网格
        if (App.settings.showGrid) {
            this.drawGrid();
        }

        // 绘制所有形状
        DrawingTools.drawAll(this.ctx);
    },

    /**
     * 绘制网格
     */
    drawGrid() {
        const gridSize = App.settings.gridSize;
        const majorInterval = gridSize * 5;

        this.ctx.save();

        // 次要网格线
        this.ctx.strokeStyle = '#E8ECF0';
        this.ctx.lineWidth = 0.5;
        this.ctx.beginPath();
        
        for (let x = gridSize; x < this.width; x += gridSize) {
            if (x % majorInterval !== 0) {
                this.ctx.moveTo(x, 0);
                this.ctx.lineTo(x, this.height);
            }
        }
        
        for (let y = gridSize; y < this.height; y += gridSize) {
            if (y % majorInterval !== 0) {
                this.ctx.moveTo(0, y);
                this.ctx.lineTo(this.width, y);
            }
        }
        
        this.ctx.stroke();

        // 主要网格线
        this.ctx.strokeStyle = '#CED4DA';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        
        for (let x = majorInterval; x < this.width; x += majorInterval) {
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
        }
        
        for (let y = majorInterval; y < this.height; y += majorInterval) {
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.width, y);
        }
        
        this.ctx.stroke();

        // 吸附开启时在网格交点绘制吸附点，勾选与否会有可见变化
        if (App.settings.snapToGrid) {
            this.ctx.fillStyle = 'rgba(74, 144, 217, 0.4)';
            for (let x = 0; x <= this.width; x += gridSize) {
                for (let y = 0; y <= this.height; y += gridSize) {
                    this.ctx.beginPath();
                    this.ctx.arc(x, y, 2, 0, Math.PI * 2);
                    this.ctx.fill();
                }
            }
        }

        this.ctx.restore();
    },

    /**
     * 将SVG字符串转换为Image对象
     */
    svgToImage(svgString, color) {
        return new Promise((resolve, reject) => {
            // 替换SVG中的currentColor为实际颜色（包括单引号和双引号的情况）
            const coloredSvg = svgString
                .replace(/stroke="currentColor"/g, `stroke="${color}"`)
                .replace(/stroke='currentColor'/g, `stroke='${color}'`)
                .replace(/fill="currentColor"/g, `fill="${color}"`)
                .replace(/fill='currentColor'/g, `fill='${color}'`);
            
            // 确保SVG有xmlns属性
            let finalSvg = coloredSvg;
            if (!finalSvg.includes('xmlns=')) {
                finalSvg = finalSvg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
            }
            
            const img = new Image();
            const svgBlob = new Blob([finalSvg], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(svgBlob);
            
            img.onload = () => {
                URL.revokeObjectURL(url);
                resolve(img);
            };
            
            img.onerror = () => {
                URL.revokeObjectURL(url);
                reject(new Error('Failed to load SVG'));
            };
            
            img.src = url;
        });
    },

    /**
     * 获取画布图像
     */
    async getCanvasImage() {
        // 创建临时画布，不包含网格
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = this.width;
        tempCanvas.height = this.height;
        const tempCtx = tempCanvas.getContext('2d');

        // 绘制白色背景
        tempCtx.fillStyle = '#FFFFFF';
        tempCtx.fillRect(0, 0, this.width, this.height);

        // 绘制形状
        DrawingTools.shapes.forEach(shape => {
            tempCtx.save();
            
            const config = shape.config;
            tempCtx.strokeStyle = config.strokeStyle;
            tempCtx.lineWidth = config.lineWidth;
            tempCtx.fillStyle = config.fillStyle;
            tempCtx.lineCap = 'round';
            tempCtx.lineJoin = 'round';

            DrawingTools.drawShape(tempCtx, shape);

            tempCtx.restore();
        });

        // 绘制文字
        DrawingTools.texts.forEach(text => {
            tempCtx.save();
            tempCtx.font = `${text.size}px sans-serif`;
            tempCtx.fillStyle = '#333333';
            tempCtx.fillText(text.content, text.x, text.y);
            tempCtx.restore();
        });

        // 绘制设备 - 先加载所有图标
        const devicePromises = DeviceManager.placedDevices.map(async (device) => {
            const svgString = Utils.getDeviceIcon(device.icon);
            const iconImage = await this.svgToImage(svgString, device.color);
            return { device, iconImage };
        });

        const devicesWithIcons = await Promise.all(devicePromises);

        // 绘制设备
        devicesWithIcons.forEach(({ device, iconImage }) => {
            tempCtx.save();
            
            // 设备图标背景
            tempCtx.fillStyle = '#FFFFFF';
            tempCtx.strokeStyle = device.color;
            tempCtx.lineWidth = 2;
            tempCtx.beginPath();
            tempCtx.roundRect(device.x, device.y, 40, 40, 8);
            tempCtx.fill();
            tempCtx.stroke();

            // 绘制设备图标
            const iconSize = 24;
            const iconX = device.x + (40 - iconSize) / 2;
            const iconY = device.y + (40 - iconSize) / 2;
            tempCtx.drawImage(iconImage, iconX, iconY, iconSize, iconSize);

            // 设备名称
            tempCtx.font = '10px sans-serif';
            tempCtx.fillStyle = '#333333';
            tempCtx.textAlign = 'center';
            tempCtx.fillText(device.name, device.x + 20, device.y + 55);

            tempCtx.restore();
        });

        return tempCanvas.toDataURL('image/png');
    },

    /**
     * 导出画布状态
     */
    exportState() {
        return {
            width: this.width,
            height: this.height,
            zoom: this.zoom
        };
    },

    /**
     * 导入画布状态
     */
    importState(state) {
        if (state) {
            this.width = state.width || 1200;
            this.height = state.height || 800;
            this.zoom = state.zoom || 1;
            this.resize();
        }
    }
};

// 导出给全局使用
window.CanvasManager = CanvasManager;
