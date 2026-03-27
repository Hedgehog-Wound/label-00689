# 使用跨平台的 nginx 镜像作为基础（支持 ARM 和 X86）
# nginx:alpine 基于 Alpine Linux，天然支持多架构
FROM nginx:1.25-alpine

# 设置标签
LABEL maintainer="NetPlan Designer"
LABEL description="网络布线设计工具 - 支持户型图绘制和网络设备布局"
LABEL version="1.0.0"

# 删除默认的 nginx 配置和页面
RUN rm -rf /usr/share/nginx/html/*

# 复制自定义 nginx 配置
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 复制静态文件到 nginx 默认目录
COPY src/ /usr/share/nginx/html/

# 设置文件权限
RUN chmod -R 755 /usr/share/nginx/html && \
    chown -R nginx:nginx /usr/share/nginx/html

# 暴露端口
EXPOSE 80

# 健康检查
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:80/ || exit 1

# 启动 nginx
CMD ["nginx", "-g", "daemon off;"]
