/**
 * 绘图工具模块
 */
const DrawingTools = {
    currentTool: 'select',
    isDrawing: false,
    startX: 0,
    startY: 0,
    shapes: [],
    texts: [],
    selectedShape: null,
    tempShape: null,

    // 工具配置
    toolConfig: {
        wall: {
            strokeStyle: '#333333',
            lineWidth: 8,
            fillStyle: '#333333'
        },
        room: {
            strokeStyle: '#666666',
            lineWidth: 2,
            fillStyle: 'rgba(200, 200, 200, 0.1)'
        },
        door: {
            strokeStyle: '#8B4513',
            lineWidth: 4,
            fillStyle: '#DEB887'
        },
        window: {
            strokeStyle: '#87CEEB',
            lineWidth: 3,
            fillStyle: '#E0F4FF'
        },
        line: {
            strokeStyle: '#333333',
            lineWidth: 2,
            fillStyle: 'transparent'
        }
    },

    /**
     * 初始化绘图工具
     */
    init() {
        this.bindToolEvents();
    },

    /**
     * 绑定工具按钮事件
     */
    bindToolEvents() {
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tool = btn.dataset.tool;
                this.setTool(tool);
            });
        });
    },

    /**
     * 设置当前工具
     */
    setTool(tool) {
        this.currentTool = tool;
        
        // 更新UI
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tool === tool);
        });

        // 更新光标
        const canvas = document.getElementById('mainCanvas');
        if (canvas) {
            switch (tool) {
                case 'select':
                    canvas.style.cursor = 'default';
                    break;
                case 'eraser':
                    canvas.style.cursor = 'cell';
                    break;
                case 'text':
                    canvas.style.cursor = 'text';
                    break;
                default:
                    canvas.style.cursor = 'crosshair';
            }
        }

        // 取消选中
        this.selectedShape = null;
        if (window.CanvasManager) {
            CanvasManager.redraw();
        }
    },

    /**
     * 开始绘制
     */
    startDrawing(x, y) {
        if (this.currentTool === 'select') {
            this.handleSelect(x, y);
            return;
        }

        if (this.currentTool === 'eraser') {
            this.handleErase(x, y);
            return;
        }

        if (this.currentTool === 'text') {
            this.handleText(x, y);
            return;
        }

        this.isDrawing = true;
        this.startX = x;
        this.startY = y;

        // 创建临时形状
        this.tempShape = {
            type: this.currentTool,
            x: x,
            y: y,
            width: 0,
            height: 0,
            endX: x,
            endY: y,
            config: { ...this.toolConfig[this.currentTool] }
        };
    },

    /**
     * 绘制中
     */
    drawing(x, y) {
        if (!this.isDrawing || !this.tempShape) return;

        // 网格吸附
        if (App.settings.snapToGrid) {
            x = Utils.snapToGrid(x, App.settings.gridSize);
            y = Utils.snapToGrid(y, App.settings.gridSize);
        }

        // 更新临时形状
        if (this.currentTool === 'line') {
            this.tempShape.endX = x;
            this.tempShape.endY = y;
        } else {
            this.tempShape.width = x - this.startX;
            this.tempShape.height = y - this.startY;
        }

        // 重绘画布
        CanvasManager.redraw();
        this.drawTempShape();
    },

    /**
     * 结束绘制
     */
    endDrawing(x, y) {
        if (!this.isDrawing) return;

        this.isDrawing = false;

        // 检查是否有效形状（不是点击）
        let isValidShape = false;
        if (this.currentTool === 'line') {
            isValidShape = Utils.distance(this.startX, this.startY, x, y) > 10;
        } else {
            isValidShape = Math.abs(this.tempShape.width) > 10 || Math.abs(this.tempShape.height) > 10;
        }

        if (isValidShape && this.tempShape) {
            // 规范化矩形坐标
            if (this.currentTool !== 'line') {
                if (this.tempShape.width < 0) {
                    this.tempShape.x += this.tempShape.width;
                    this.tempShape.width = Math.abs(this.tempShape.width);
                }
                if (this.tempShape.height < 0) {
                    this.tempShape.y += this.tempShape.height;
                    this.tempShape.height = Math.abs(this.tempShape.height);
                }
            }

            // 保存形状
            this.tempShape.id = Utils.generateId();
            this.shapes.push(this.tempShape);
        }

        this.tempShape = null;
        CanvasManager.redraw();
    },

    /**
     * 绘制临时形状
     */
    drawTempShape() {
        if (!this.tempShape) return;

        const ctx = CanvasManager.ctx;
        ctx.save();

        const config = this.tempShape.config;
        ctx.strokeStyle = config.strokeStyle;
        ctx.lineWidth = config.lineWidth;
        ctx.fillStyle = config.fillStyle;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // 设置虚线预览
        ctx.setLineDash([5, 5]);

        this.drawShape(ctx, this.tempShape);

        ctx.restore();
    },

    /**
     * 绘制形状
     */
    drawShape(ctx, shape) {
        ctx.beginPath();

        switch (shape.type) {
            case 'wall':
                this.drawWall(ctx, shape);
                break;
            case 'room':
                this.drawRoom(ctx, shape);
                break;
            case 'door':
                this.drawDoor(ctx, shape);
                break;
            case 'window':
                this.drawWindow(ctx, shape);
                break;
            case 'line':
                this.drawLine(ctx, shape);
                break;
        }
    },

    /**
     * 绘制墙体
     */
    drawWall(ctx, shape) {
        ctx.fillRect(shape.x, shape.y, shape.width, shape.height);
        ctx.strokeRect(shape.x, shape.y, shape.width, shape.height);
    },

    /**
     * 绘制房间
     */
    drawRoom(ctx, shape) {
        ctx.fillRect(shape.x, shape.y, shape.width, shape.height);
        ctx.strokeRect(shape.x, shape.y, shape.width, shape.height);

        // 绘制尺寸标注
        const widthM = (shape.width / App.settings.scale).toFixed(1);
        const heightM = (shape.height / App.settings.scale).toFixed(1);
        
        ctx.save();
        ctx.setLineDash([]);
        ctx.font = '12px sans-serif';
        ctx.fillStyle = '#666666';
        ctx.textAlign = 'center';
        
        // 宽度标注
        ctx.fillText(`${widthM}m`, shape.x + shape.width / 2, shape.y - 5);
        
        // 高度标注
        ctx.save();
        ctx.translate(shape.x - 5, shape.y + shape.height / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(`${heightM}m`, 0, 0);
        ctx.restore();
        
        ctx.restore();
    },

    /**
     * 绘制门
     */
    drawDoor(ctx, shape) {
        const config = shape.config;
        const w = shape.width;
        const h = shape.height;
        const absW = Math.abs(w);
        const absH = Math.abs(h);

        // 门框
        ctx.strokeStyle = config.strokeStyle;
        ctx.lineWidth = config.lineWidth;

        // 半径不能为负，且需有最小绘图尺寸
        const minRadius = 1;

        // 根据方向绘制门
        if (absW > absH) {
            // 水平门
            ctx.beginPath();
            ctx.moveTo(shape.x, shape.y);
            ctx.lineTo(shape.x + w, shape.y);
            ctx.stroke();

            // 门扇弧线：半径取宽度绝对值，避免拖拽时负值导致 arc 报错
            const radius = Math.max(absW, minRadius);
            ctx.beginPath();
            ctx.arc(shape.x, shape.y, radius, 0, Math.PI / 2);
            ctx.stroke();
        } else {
            // 垂直门
            ctx.beginPath();
            ctx.moveTo(shape.x, shape.y);
            ctx.lineTo(shape.x, shape.y + h);
            ctx.stroke();

            // 门扇弧线：半径取高度绝对值
            const radius = Math.max(absH, minRadius);
            ctx.beginPath();
            ctx.arc(shape.x, shape.y, radius, 0, Math.PI / 2);
            ctx.stroke();
        }
    },

    /**
     * 绘制窗户
     */
    drawWindow(ctx, shape) {
        const config = shape.config;
        
        ctx.strokeStyle = config.strokeStyle;
        ctx.lineWidth = config.lineWidth;
        ctx.fillStyle = config.fillStyle;
        
        // 窗框
        ctx.fillRect(shape.x, shape.y, shape.width, shape.height);
        ctx.strokeRect(shape.x, shape.y, shape.width, shape.height);
        
        // 窗格线
        if (Math.abs(shape.width) > Math.abs(shape.height)) {
            // 水平窗户
            ctx.beginPath();
            ctx.moveTo(shape.x + shape.width / 2, shape.y);
            ctx.lineTo(shape.x + shape.width / 2, shape.y + shape.height);
            ctx.stroke();
        } else {
            // 垂直窗户
            ctx.beginPath();
            ctx.moveTo(shape.x, shape.y + shape.height / 2);
            ctx.lineTo(shape.x + shape.width, shape.y + shape.height / 2);
            ctx.stroke();
        }
    },

    /**
     * 绘制线条
     */
    drawLine(ctx, shape) {
        ctx.moveTo(shape.x, shape.y);
        ctx.lineTo(shape.endX, shape.endY);
        ctx.stroke();
    },

    /**
     * 处理选择
     */
    handleSelect(x, y) {
        this.selectedShape = null;

        // 从后往前检测（上层优先）
        for (let i = this.shapes.length - 1; i >= 0; i--) {
            const shape = this.shapes[i];
            if (this.isPointInShape(x, y, shape)) {
                this.selectedShape = shape;
                break;
            }
        }

        CanvasManager.redraw();
    },

    /**
     * 处理擦除
     */
    handleErase(x, y) {
        for (let i = this.shapes.length - 1; i >= 0; i--) {
            const shape = this.shapes[i];
            if (this.isPointInShape(x, y, shape)) {
                this.shapes.splice(i, 1);
                break;
            }
        }

        // 检查文字
        for (let i = this.texts.length - 1; i >= 0; i--) {
            const text = this.texts[i];
            if (this.isPointInText(x, y, text)) {
                this.texts.splice(i, 1);
                break;
            }
        }

        CanvasManager.redraw();
    },

    /**
     * 处理文字输入
     */
    handleText(x, y) {
        Utils.toggleModal('textModal', true);
        
        const confirmBtn = document.getElementById('confirmText');
        const cancelBtn = document.getElementById('cancelText');
        const closeBtn = document.getElementById('closeTextModal');
        const input = document.getElementById('textContent');
        const sizeSelect = document.getElementById('textSize');

        input.value = '';
        input.focus();

        const handleConfirm = () => {
            const content = input.value.trim();
            if (content) {
                this.texts.push({
                    id: Utils.generateId(),
                    x: x,
                    y: y,
                    content: content,
                    size: parseInt(sizeSelect.value)
                });
                CanvasManager.redraw();
            }
            cleanup();
        };

        const handleCancel = () => {
            cleanup();
        };

        const cleanup = () => {
            Utils.toggleModal('textModal', false);
            confirmBtn.removeEventListener('click', handleConfirm);
            cancelBtn.removeEventListener('click', handleCancel);
            closeBtn.removeEventListener('click', handleCancel);
        };

        confirmBtn.addEventListener('click', handleConfirm);
        cancelBtn.addEventListener('click', handleCancel);
        closeBtn.addEventListener('click', handleCancel);
    },

    /**
     * 检测点是否在形状内
     */
    isPointInShape(x, y, shape) {
        if (shape.type === 'line') {
            // 线条检测 - 计算点到线段的距离
            const d = this.pointToLineDistance(x, y, shape.x, shape.y, shape.endX, shape.endY);
            return d < 10;
        } else {
            // 矩形检测
            return Utils.pointInRect(x, y, shape.x, shape.y, shape.width, shape.height);
        }
    },

    /**
     * 检测点是否在文字内
     */
    isPointInText(x, y, text) {
        const width = text.content.length * text.size * 0.6;
        const height = text.size;
        return Utils.pointInRect(x, y, text.x, text.y - height, width, height);
    },

    /**
     * 点到线段的距离
     */
    pointToLineDistance(px, py, x1, y1, x2, y2) {
        const A = px - x1;
        const B = py - y1;
        const C = x2 - x1;
        const D = y2 - y1;

        const dot = A * C + B * D;
        const lenSq = C * C + D * D;
        let param = -1;
        
        if (lenSq !== 0) {
            param = dot / lenSq;
        }

        let xx, yy;

        if (param < 0) {
            xx = x1;
            yy = y1;
        } else if (param > 1) {
            xx = x2;
            yy = y2;
        } else {
            xx = x1 + param * C;
            yy = y1 + param * D;
        }

        const dx = px - xx;
        const dy = py - yy;
        return Math.sqrt(dx * dx + dy * dy);
    },

    /**
     * 绘制所有形状
     */
    drawAll(ctx) {
        // 绘制形状
        this.shapes.forEach(shape => {
            ctx.save();
            
            const config = shape.config;
            ctx.strokeStyle = config.strokeStyle;
            ctx.lineWidth = config.lineWidth;
            ctx.fillStyle = config.fillStyle;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.setLineDash([]);

            this.drawShape(ctx, shape);

            // 绘制选中状态
            if (this.selectedShape && this.selectedShape.id === shape.id) {
                ctx.strokeStyle = '#4A90D9';
                ctx.lineWidth = 2;
                ctx.setLineDash([5, 5]);
                
                if (shape.type === 'line') {
                    const padding = 5;
                    ctx.strokeRect(
                        Math.min(shape.x, shape.endX) - padding,
                        Math.min(shape.y, shape.endY) - padding,
                        Math.abs(shape.endX - shape.x) + padding * 2,
                        Math.abs(shape.endY - shape.y) + padding * 2
                    );
                } else {
                    ctx.strokeRect(shape.x - 5, shape.y - 5, shape.width + 10, shape.height + 10);
                }
            }

            ctx.restore();
        });

        // 绘制文字
        this.texts.forEach(text => {
            ctx.save();
            ctx.font = `${text.size}px sans-serif`;
            ctx.fillStyle = '#333333';
            ctx.fillText(text.content, text.x, text.y);
            ctx.restore();
        });
    },

    /**
     * 删除选中的形状
     */
    deleteSelected() {
        if (this.selectedShape) {
            const index = this.shapes.findIndex(s => s.id === this.selectedShape.id);
            if (index !== -1) {
                this.shapes.splice(index, 1);
                this.selectedShape = null;
                CanvasManager.redraw();
            }
        }
    },

    /**
     * 清空所有形状
     */
    clearAll() {
        this.shapes = [];
        this.texts = [];
        this.selectedShape = null;
        this.tempShape = null;
        CanvasManager.redraw();
    },

    /**
     * 导出形状数据
     */
    exportShapes() {
        return {
            shapes: Utils.deepClone(this.shapes),
            texts: Utils.deepClone(this.texts)
        };
    },

    /**
     * 导入形状数据
     */
    importShapes(data) {
        this.shapes = data.shapes || [];
        this.texts = data.texts || [];
        this.selectedShape = null;
        CanvasManager.redraw();
    }
};

// 导出给全局使用
window.DrawingTools = DrawingTools;
