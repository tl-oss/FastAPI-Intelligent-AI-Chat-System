#!/usr/bin/env bash

echo "🚀 启动 AI 聊天平台开发环境..."

echo ""
echo "📦 检查并启动 Docker 服务..."
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker 未启动，请先启动 Docker Desktop"
    exit 1
fi

echo ""
echo "🐘 启动 PostgreSQL..."
docker run -d --name ai-chat-postgres \
  -e POSTGRES_DB=ai_chat \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  --health-cmd="pg_isready -U postgres" \
  --health-interval=10s \
  --health-timeout=5s \
  --health-retries=5 \
  postgres:15-alpine || echo "PostgreSQL 容器已存在或启动失败"

echo ""
echo "🔴 启动 Redis..."
docker run -d --name ai-chat-redis \
  -p 6379:6379 \
  redis:7-alpine || echo "Redis 容器已存在或启动失败"

echo ""
echo "⏳ 等待数据库就绪..."
sleep 5

echo ""
echo "📦 安装后端依赖..."
cd backend
if [ ! -d "venv" ]; then
    python -m venv venv
fi
source venv/bin/activate
pip install -r requirements.txt

echo ""
echo "🗄️  初始化数据库..."
python app/init_db.py

echo ""
echo "🚀 启动后端服务 (端口 8000)..."
python run.py &
BACKEND_PID=$!

echo ""
echo "📦 安装前端依赖..."
cd ../frontend
npm install

echo ""
echo "🎨 启动前端服务 (端口 3000)..."
npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ 服务启动完成！"
echo ""
echo "📋 访问地址："
echo "   前端: http://localhost:3000"
echo "   后端 API: http://localhost:8000"
echo "   API 文档: http://localhost:8000/docs"
echo ""
echo "🔑 默认管理员账号："
echo "   邮箱: admin@example.com"
echo "   密码: admin123"
echo ""
echo "按 Ctrl+C 停止所有服务"

# 等待用户中断
trap "echo ''; echo '🛑 正在停止服务...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; docker stop ai-chat-postgres ai-chat-redis 2>/dev/null; exit" INT
wait
