/**
 * 导出功能模块
 */
const ExportManager = {
    /**
     * 导出为Word文档
     */
    async exportToWord() {
        try {
            Utils.showToast('文档生成中...', 'info');
            const projectName = document.getElementById('projectName').value || '网络布线方案';
            const statistics = DeviceManager.getStatistics();
            const canvasImage = await CanvasManager.getCanvasImage();

            // 检查是否加载了docx库
            if (typeof docx === 'undefined') {
                // 如果没有加载docx库，使用简化版导出
                this.exportSimpleDocument(projectName, statistics, canvasImage);
                return;
            }

            // 使用docx库生成文档
            const doc = this.createDocxDocument(projectName, statistics, canvasImage);
            
            // 生成并下载
            const blob = await docx.Packer.toBlob(doc);
            Utils.downloadFile(blob, `${projectName}_${this.getDateString()}.docx`);

        } catch (error) {
            console.error('导出错误:', error);
            // 降级到简化版导出
            try {
                const projectName = document.getElementById('projectName').value || '网络布线方案';
                const statistics = DeviceManager.getStatistics();
                const canvasImage = await CanvasManager.getCanvasImage();
                this.exportSimpleDocument(projectName, statistics, canvasImage);
            } catch (fallbackError) {
                console.error('降级导出也失败:', fallbackError);
                Utils.showToast('导出失败，请重试', 'error');
            }
        }
    },

    /**
     * 导出为PNG图片
     */
    async exportToPNG() {
        try {
            Utils.showToast('图片生成中...', 'info');
            const projectName = document.getElementById('projectName').value || '网络布线方案';
            const canvasImage = await CanvasManager.getCanvasImage();
            
            // 将base64转换为Blob
            const byteString = atob(canvasImage.split(',')[1]);
            const mimeString = canvasImage.split(',')[0].split(':')[1].split(';')[0];
            const ab = new ArrayBuffer(byteString.length);
            const ia = new Uint8Array(ab);
            for (let i = 0; i < byteString.length; i++) {
                ia[i] = byteString.charCodeAt(i);
            }
            const blob = new Blob([ab], { type: mimeString });
            
            // 下载文件
            Utils.downloadFile(blob, `${projectName}_${this.getDateString()}.png`);
            Utils.showToast('方案已导出为PNG格式', 'success');
        } catch (error) {
            console.error('PNG导出错误:', error);
            Utils.showToast('PNG导出失败，请重试', 'error');
        }
    },

    /**
     * 创建DOCX文档
     */
    createDocxDocument(projectName, statistics, imageData) {
        const { Document, Paragraph, TextRun, Table, TableRow, TableCell, 
                ImageRun, HeadingLevel, AlignmentType, BorderStyle, 
                WidthType, convertInchesToTwip } = docx;

        // 创建文档
        const doc = new Document({
            sections: [{
                properties: {},
                children: [
                    // 标题
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: projectName,
                                bold: true,
                                size: 48
                            })
                        ],
                        heading: HeadingLevel.TITLE,
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 400 }
                    }),

                    // 副标题 - 日期
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: `生成日期: ${Utils.formatDate(new Date())}`,
                                size: 24,
                                color: '666666'
                            })
                        ],
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 600 }
                    }),

                    // 章节1：设计图
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: '一、设计图',
                                bold: true,
                                size: 32
                            })
                        ],
                        heading: HeadingLevel.HEADING_1,
                        spacing: { before: 400, after: 200 }
                    }),

                    // 设计图图片
                    new Paragraph({
                        children: [
                            new ImageRun({
                                data: this.dataURLtoUint8Array(imageData),
                                transformation: {
                                    width: 600,
                                    height: 400
                                }
                            })
                        ],
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 400 }
                    }),

                    // 章节2：设备清单
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: '二、设备清单',
                                bold: true,
                                size: 32
                            })
                        ],
                        heading: HeadingLevel.HEADING_1,
                        spacing: { before: 400, after: 200 }
                    }),

                    // 统计概览
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: `设备总数: ${statistics.totalDevices} 台`,
                                size: 24
                            }),
                            new TextRun({
                                text: `    设备种类: ${statistics.deviceTypes} 种`,
                                size: 24
                            })
                        ],
                        spacing: { after: 300 }
                    }),

                    // 设备清单表格
                    this.createDeviceTable(statistics.items),

                    // 章节3：费用汇总
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: '三、费用汇总',
                                bold: true,
                                size: 32
                            })
                        ],
                        heading: HeadingLevel.HEADING_1,
                        spacing: { before: 400, after: 200 }
                    }),

                    // 总费用
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: '方案总费用: ',
                                size: 28
                            }),
                            new TextRun({
                                text: Utils.formatCurrency(statistics.totalCost),
                                bold: true,
                                size: 36,
                                color: '4A90D9'
                            })
                        ],
                        spacing: { after: 400 }
                    }),

                    // 签名区
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: '四、确认签字',
                                bold: true,
                                size: 32
                            })
                        ],
                        heading: HeadingLevel.HEADING_1,
                        spacing: { before: 600, after: 200 }
                    }),

                    new Paragraph({
                        children: [
                            new TextRun({
                                text: '客户签字: ________________',
                                size: 24
                            }),
                            new TextRun({
                                text: '        日期: ________________',
                                size: 24
                            })
                        ],
                        spacing: { after: 300 }
                    }),

                    new Paragraph({
                        children: [
                            new TextRun({
                                text: '设计师签字: ________________',
                                size: 24
                            }),
                            new TextRun({
                                text: '      日期: ________________',
                                size: 24
                            })
                        ]
                    })
                ]
            }]
        });

        return doc;
    },

    /**
     * 创建设备表格
     */
    createDeviceTable(items) {
        const { Table, TableRow, TableCell, Paragraph, TextRun, 
                BorderStyle, WidthType } = docx;

        if (!items || items.length === 0) {
            return new Paragraph({
                children: [
                    new TextRun({
                        text: '暂无设备',
                        italics: true,
                        color: '999999'
                    })
                ]
            });
        }

        const borderStyle = {
            style: BorderStyle.SINGLE,
            size: 1,
            color: 'CCCCCC'
        };

        const cellBorders = {
            top: borderStyle,
            bottom: borderStyle,
            left: borderStyle,
            right: borderStyle
        };

        // 表头
        const headerRow = new TableRow({
            children: [
                new TableCell({
                    children: [new Paragraph({ 
                        children: [new TextRun({ text: '序号', bold: true })]
                    })],
                    borders: cellBorders,
                    shading: { fill: 'F5F5F5' }
                }),
                new TableCell({
                    children: [new Paragraph({ 
                        children: [new TextRun({ text: '设备名称', bold: true })]
                    })],
                    borders: cellBorders,
                    shading: { fill: 'F5F5F5' }
                }),
                new TableCell({
                    children: [new Paragraph({ 
                        children: [new TextRun({ text: '单价', bold: true })]
                    })],
                    borders: cellBorders,
                    shading: { fill: 'F5F5F5' }
                }),
                new TableCell({
                    children: [new Paragraph({ 
                        children: [new TextRun({ text: '数量', bold: true })]
                    })],
                    borders: cellBorders,
                    shading: { fill: 'F5F5F5' }
                }),
                new TableCell({
                    children: [new Paragraph({ 
                        children: [new TextRun({ text: '小计', bold: true })]
                    })],
                    borders: cellBorders,
                    shading: { fill: 'F5F5F5' }
                })
            ]
        });

        // 数据行
        const dataRows = items.map((item, index) => {
            return new TableRow({
                children: [
                    new TableCell({
                        children: [new Paragraph({ 
                            children: [new TextRun({ text: String(index + 1) })]
                        })],
                        borders: cellBorders
                    }),
                    new TableCell({
                        children: [new Paragraph({ 
                            children: [new TextRun({ text: item.name })]
                        })],
                        borders: cellBorders
                    }),
                    new TableCell({
                        children: [new Paragraph({ 
                            children: [new TextRun({ text: Utils.formatCurrency(item.price) })]
                        })],
                        borders: cellBorders
                    }),
                    new TableCell({
                        children: [new Paragraph({ 
                            children: [new TextRun({ text: String(item.count) })]
                        })],
                        borders: cellBorders
                    }),
                    new TableCell({
                        children: [new Paragraph({ 
                            children: [new TextRun({ text: Utils.formatCurrency(item.subtotal) })]
                        })],
                        borders: cellBorders
                    })
                ]
            });
        });

        return new Table({
            rows: [headerRow, ...dataRows],
            width: {
                size: 100,
                type: WidthType.PERCENTAGE
            }
        });
    },

    /**
     * DataURL转Uint8Array
     */
    dataURLtoUint8Array(dataURL) {
        const base64 = dataURL.split(',')[1];
        const binary = atob(base64);
        const array = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            array[i] = binary.charCodeAt(i);
        }
        return array;
    },

    /**
     * 简化版文档导出（当docx库不可用时）
     */
    exportSimpleDocument(projectName, statistics, imageData) {
        // 生成HTML内容
        const htmlContent = this.generateHTMLDocument(projectName, statistics, imageData);
        
        // 创建Blob并下载
        const blob = new Blob([htmlContent], { type: 'application/msword' });
        Utils.downloadFile(blob, `${projectName}_${this.getDateString()}.doc`);
        
        Utils.showToast('方案已导出为DOC格式', 'success');
    },

    /**
     * 生成HTML文档
     */
    generateHTMLDocument(projectName, statistics, imageData) {
        const date = Utils.formatDate(new Date());
        
        let deviceTableRows = '';
        if (statistics.items && statistics.items.length > 0) {
            statistics.items.forEach((item, index) => {
                deviceTableRows += `
                    <tr>
                        <td style="border: 1px solid #ccc; padding: 8px; text-align: center;">${index + 1}</td>
                        <td style="border: 1px solid #ccc; padding: 8px;">${item.name}</td>
                        <td style="border: 1px solid #ccc; padding: 8px; text-align: right;">${Utils.formatCurrency(item.price)}</td>
                        <td style="border: 1px solid #ccc; padding: 8px; text-align: center;">${item.count}</td>
                        <td style="border: 1px solid #ccc; padding: 8px; text-align: right;">${Utils.formatCurrency(item.subtotal)}</td>
                    </tr>
                `;
            });
        } else {
            deviceTableRows = `
                <tr>
                    <td colspan="5" style="border: 1px solid #ccc; padding: 20px; text-align: center; color: #999;">
                        暂无设备
                    </td>
                </tr>
            `;
        }

        return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${projectName}</title>
    <style>
        body {
            font-family: "Microsoft YaHei", "SimSun", Arial, sans-serif;
            max-width: 800px;
            margin: 0 auto;
            padding: 40px;
            color: #333;
        }
        h1 {
            text-align: center;
            color: #333;
            margin-bottom: 10px;
        }
        .date {
            text-align: center;
            color: #666;
            margin-bottom: 40px;
        }
        h2 {
            color: #4A90D9;
            border-bottom: 2px solid #4A90D9;
            padding-bottom: 10px;
            margin-top: 40px;
        }
        .design-image {
            text-align: center;
            margin: 20px 0;
        }
        .design-image img {
            max-width: 100%;
            border: 1px solid #ddd;
            border-radius: 8px;
        }
        .stats {
            margin: 20px 0;
            padding: 15px;
            background: #f5f5f5;
            border-radius: 8px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
        }
        th {
            background: #f5f5f5;
            border: 1px solid #ccc;
            padding: 10px;
            text-align: left;
        }
        .total-cost {
            font-size: 24px;
            color: #4A90D9;
            font-weight: bold;
            margin: 20px 0;
        }
        .signature {
            margin-top: 60px;
        }
        .signature-line {
            margin: 20px 0;
        }
    </style>
</head>
<body>
    <h1>${projectName}</h1>
    <p class="date">生成日期: ${date}</p>
    
    <h2>一、设计图</h2>
    <div class="design-image">
        <img src="${imageData}" alt="设计图">
    </div>
    
    <h2>二、设备清单</h2>
    <div class="stats">
        <span>设备总数: <strong>${statistics.totalDevices}</strong> 台</span>
        &nbsp;&nbsp;&nbsp;&nbsp;
        <span>设备种类: <strong>${statistics.deviceTypes}</strong> 种</span>
    </div>
    
    <table>
        <thead>
            <tr>
                <th style="width: 50px;">序号</th>
                <th>设备名称</th>
                <th style="width: 100px;">单价</th>
                <th style="width: 60px;">数量</th>
                <th style="width: 100px;">小计</th>
            </tr>
        </thead>
        <tbody>
            ${deviceTableRows}
        </tbody>
    </table>
    
    <h2>三、费用汇总</h2>
    <p class="total-cost">方案总费用: ${Utils.formatCurrency(statistics.totalCost)}</p>
    
    <h2>四、确认签字</h2>
    <div class="signature">
        <p class="signature-line">客户签字: ________________ &nbsp;&nbsp;&nbsp;&nbsp; 日期: ________________</p>
        <p class="signature-line">设计师签字: ________________ &nbsp;&nbsp;&nbsp;&nbsp; 日期: ________________</p>
    </div>
</body>
</html>
        `;
    },

    /**
     * 获取日期字符串
     */
    getDateString() {
        const now = new Date();
        return `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    },

    /**
     * 导出项目JSON
     */
    exportProjectJSON() {
        const project = App.getProjectData();
        const jsonStr = JSON.stringify(project, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        Utils.downloadFile(blob, `${project.name}_${this.getDateString()}.json`);
        Utils.showToast('项目数据已导出', 'success');
    },

    /**
     * 导入项目JSON
     */
    importProjectJSON(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const project = JSON.parse(e.target.result);
                    resolve(project);
                } catch (error) {
                    reject(new Error('无效的项目文件'));
                }
            };
            reader.onerror = () => reject(new Error('读取文件失败'));
            reader.readAsText(file);
        });
    }
};

// 导出给全局使用
window.ExportManager = ExportManager;
