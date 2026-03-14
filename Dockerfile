# ==========================================
# 阶段 1: 构建 Vue 3 前端静态文件
# ==========================================
FROM node:20.15.1-alpine AS frontend-builder

WORKDIR /app/client

# 首先拷贝 package.json 充分利用 Docker 缓存
COPY client/package*.json ./
RUN npm install

# 拷贝前端源码并进行打包
COPY client/ ./
RUN npm run build
# 打包生成的产物位于 /app/client/dist


# ==========================================
# 阶段 2: 构建 Node.js 后端及 Nginx 最终运行环境
# ==========================================
FROM node:20.15.1-alpine

WORKDIR /app

# 安装 Nginx，并清理 alpine 包管理器缓存
RUN apk add --no-cache nginx

# 将阶段 1 打包好的前端 dist 文件夹复制到 Nginx 的默认代理目录
COPY --from=frontend-builder /app/client/dist /usr/share/nginx/html

# 设置 Node 后端工作区
WORKDIR /app/server

# 拷贝后端库配置并安装生产环境依赖
# (这一步会自动编译 SQLite 关联的底层 C/C++ 依赖)
COPY server/package*.json ./
RUN npm install --production

# 拷贝后端的业务代码
COPY server/ ./

# ------------------------------------------
# 配置 Nginx: 让 80 端口既服务前端网页，又代理后端 API
# ------------------------------------------
COPY nginx.conf /etc/nginx/http.d/default.conf

# ------------------------------------------
# 准备启动脚本
# ------------------------------------------
# 我们需要同时在后台运行 nginx，并在前台运行 Node.js 使得容器保持存活
RUN echo "nginx; node app.js" > /app/start.sh
RUN chmod +x /app/start.sh

# 告诉 Docker 暴露 80 端口给外部映射
EXPOSE 80

# 启动容器时执行脚本
CMD ["/bin/sh", "/app/start.sh"]
