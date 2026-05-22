# AI 智能聊天平台

一个基于 FastAPI + React + PostgreSQL 的现代化 AI 聊天平台，支持实时对话、多会话管理、文件上传、Token 计费等功能。

## 功能特性

- ✅ **用户认证** - JWT 认证、注册/登录、Token 自动刷新
- ✅ **AI 聊天** - 对接 OpenAI API，支持多种模型
- ✅ **实时通信** - WebSocket 实时聊天，流式响应
- ✅ **多会话管理** - 创建、重命名、删除多个对话
- ✅ **Markdown 渲染** - 支持代码高亮、表格、列表等
- ✅ **文件上传** - 支持图片、PDF、文本文件上传
- ✅ **Token 计费** - 精确的 Token 统计和费用计算
- ✅ **用量统计** - 详细的使用记录和消费图表
- ✅ **管理后台** - 用户管理、公告管理、系统配置
- ✅ **响应式设计** - 完美适配桌面和移动端
- ✅ **深色模式** - 支持明暗主题切换

## 技术栈

### 后端
- **FastAPI** - 高性能 Python Web 框架
- **PostgreSQL** - 关系型数据库
- **SQLAlchemy** - ORM 框架（异步）
- **Alembic** - 数据库迁移工具
- **Redis** - 缓存和消息队列
- **Celery** - 异步任务队列
- **JWT** - 用户认证
- **OpenAI API** - AI 对话接口
- **tiktoken** - Token 计算

### 前端
- **React 18** - 用户界面框架
- **TypeScript** - 类型安全
- **Vite** - 构建工具
- **TailwindCSS** - 原子化 CSS
- **Zustand** - 状态管理
- **React Router** - 路由管理
- **React Markdown** - Markdown 渲染
- **Lucide React** - 图标库
- **Sonner** - Toast 消息

## 项目结构

```
ai-chat-platform/
├── backend/                 # 后端
│   ├── app/
│   │   ├── api/             # API 路由
│   │   │   ├── auth.py      # 认证接口
│   │   │   ├── chat.py      # 聊天接口
│   │   │   ├── files.py     # 文件接口
│   │   │   ├── admin.py     # 管理后台接口
│   │   │   ├── public.py    # 公开接口
│   │   │   └── websocket.py # WebSocket
│   │   ├── core/            # 核心配置
│   │   │   ├── config.py    # 配置
│   │   │   ├── database.py  # 数据库
│   │   │   └── security.py  # 安全
│   │   ├── models/          # 数据模型
│   │   ├── schemas/         # Pydantic 模型
│   │   ├── services/        # 业务服务
│   │   │   ├── openai_service.py
│   │   │   ├── billing_service.py
│   │   │   ├── redis_service.py
│   │   │   └── file_service.py
│   │   ├── main.py          # 应用入口
│   │   ├── init_db.py       # 数据库初始化
│   │   └── celery_worker.py # Celery 任务
│   ├── alembic/             # 数据库迁移
│   ├── requirements.txt     # Python 依赖
│   ├── .env.example         # 环境变量示例
│   ├── Dockerfile           # Docker 配置
│   └── run.py               # 启动脚本
│
├── frontend/                # 前端
│   ├── src/
│   │   ├── components/      # 组件
│   │   ├── layouts/         # 布局组件
│   │   ├── pages/           # 页面
│   │   │   ├── admin/       # 管理后台页面
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── Chat.tsx
│   │   │   ├── Files.tsx
│   │   │   ├── Usage.tsx
│   │   │   └── Settings.tsx
│   │   ├── services/        # API 服务
│   │   ├── store/           # 状态管理
│   │   ├── lib/             # 工具库
│   │   ├── types/           # TypeScript 类型
│   │   ├── App.tsx          # 主应用
│   │   ├── main.tsx         # 入口
│   │   └── index.css        # 全局样式
│   ├── Dockerfile           # Docker 配置
│   ├── nginx.conf           # Nginx 配置
│   ├── tailwind.config.js   # Tailwind 配置
│   ├── tsconfig.json        # TypeScript 配置
│   └── vite.config.ts       # Vite 配置
│
├── docker-compose.yml       # Docker Compose
└── README.md                # 项目文档
```

## 快速开始

### 方式一：Docker 部署（推荐）

1. 克隆项目并进入目录
```bash
git clone <repository-url>
cd ai-chat-platform
```

2. 配置环境变量
```bash
cp backend/.env.example .env
# 编辑 .env 文件，修改以下配置：
# - SECRET_KEY: 使用随机字符串
# - OPENAI_API_KEY: 你的 OpenAI API Key
# - ADMIN_EMAIL / ADMIN_PASSWORD: 管理员账号密码
```

3. 启动所有服务
```bash
docker-compose up -d
```

4. 初始化数据库（首次运行）
```bash
docker-compose exec backend python app/init_db.py
```

5. 访问应用
- 前端: http://localhost
- 后端 API: http://localhost/api
- API 文档: http://localhost/docs
- 管理后台: http://localhost/admin

### 方式二：本地开发

#### 后端启动

1. 进入后端目录
```bash
cd backend
```

2. 创建虚拟环境并安装依赖
```bash
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

3. 配置环境变量
```bash
cp .env.example .env
# 编辑 .env 文件
```

4. 确保 PostgreSQL 和 Redis 正在运行

5. 初始化数据库
```bash
python app/init_db.py
```

6. 启动后端服务
```bash
python run.py
```

7. 启动 Celery Worker（新终端）
```bash
celery -A app.celery_worker.celery worker --loglevel=info
```

8. 启动 Celery Beat（新终端）
```bash
celery -A app.celery_worker.celery beat --loglevel=info
```

#### 前端启动

1. 进入前端目录
```bash
cd frontend
```

2. 安装依赖
```bash
npm install
```

3. 启动开发服务器
```bash
npm run dev
```

4. 访问 http://localhost:3000

## 数据库设计

### 核心表结构

1. **users** - 用户表
   - id, email, username, password_hash, avatar
   - is_active, is_admin, balance, total_tokens_used
   - created_at, updated_at, last_login_at

2. **chat_sessions** - 会话表
   - id, user_id, title, model, system_prompt
   - temperature, max_tokens, is_active
   - created_at, updated_at

3. **messages** - 消息表
   - id, session_id, role, content
   - file_ids, metadata, created_at

4. **token_usage** - Token 消费记录表
   - id, user_id, session_id, message_id
   - model, prompt_tokens, completion_tokens, total_tokens, cost
   - created_at

5. **files** - 文件表
   - id, user_id, filename, original_filename
   - file_path, file_size, mime_type, file_hash
   - created_at

6. **system_configs** - 系统配置表
   - id, key, value, description
   - created_at, updated_at

7. **announcements** - 公告表
   - id, title, content, is_active, priority, created_at

## API 接口

### 认证接口
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/refresh` - 刷新 Token
- `GET /api/auth/me` - 获取当前用户信息
- `PUT /api/auth/me` - 更新个人信息
- `POST /api/auth/logout` - 退出登录

### 聊天接口
- `GET /api/chat/sessions` - 获取会话列表
- `POST /api/chat/sessions` - 创建会话
- `GET /api/chat/sessions/{id}` - 获取会话详情
- `PUT /api/chat/sessions/{id}` - 更新会话
- `DELETE /api/chat/sessions/{id}` - 删除会话（软删除）
- `GET /api/chat/sessions/{id}/messages` - 获取消息列表
- `POST /api/chat/sessions/{id}/messages` - 发送消息
- `GET /api/chat/usage/{period}` - 获取用量统计
- `GET /api/chat/usage` - 获取消费记录

### 文件接口
- `GET /api/files` - 获取文件列表
- `POST /api/files/upload` - 上传文件
- `GET /api/files/{id}` - 获取文件信息
- `GET /api/files/{id}/download` - 下载文件
- `PUT /api/files/{id}` - 更新文件信息
- `DELETE /api/files/{id}` - 删除文件

### 管理后台接口
- `GET /api/admin/stats` - 获取系统统计
- `GET /api/admin/users` - 获取用户列表
- `GET /api/admin/users/{id}` - 获取用户详情
- `PUT /api/admin/users/{id}` - 更新用户信息
- `GET /api/admin/users/{id}/usage` - 获取用户消费记录
- `GET /api/admin/configs` - 获取系统配置
- `PUT /api/admin/configs/{key}` - 更新系统配置
- `GET /api/admin/announcements` - 获取公告列表
- `POST /api/admin/announcements` - 创建公告
- `PUT /api/admin/announcements/{id}` - 更新公告
- `DELETE /api/admin/announcements/{id}` - 删除公告
- `GET /api/admin/sessions` - 获取所有会话

### WebSocket
- `WS /ws/chat` - 实时聊天连接

## 部署到生产环境

### 服务器要求
- 2核 4GB 以上配置
- 20GB 以上存储空间
- 已安装 Docker 和 Docker Compose

### 部署步骤

1. 克隆代码到服务器
```bash
git clone <repository-url>
cd ai-chat-platform
```

2. 创建环境变量文件
```bash
cat > .env << EOF
SECRET_KEY=$(openssl rand -hex 32)
OPENAI_API_KEY=sk-your-openai-api-key
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD=your-secure-password
EOF
```

3. 修改 docker-compose.yml 中的 CORS_ORIGINS
```yaml
CORS_ORIGINS=https://yourdomain.com
```

4. 修改 frontend/nginx.conf 中的 server_name
```
server_name yourdomain.com;
```

5. 启动服务
```bash
docker-compose up -d
```

6. 初始化数据库
```bash
docker-compose exec backend python app/init_db.py
```

7. 配置 SSL（可选，推荐）
```bash
# 使用 Let's Encrypt 免费证书
# 或者在 Nginx 中配置你的证书
```

### 备份和恢复

#### 数据库备份
```bash
docker exec ai-chat-postgres pg_dump -U postgres ai_chat > backup.sql
```

#### 数据库恢复
```bash
cat backup.sql | docker exec -i ai-chat-postgres psql -U postgres ai_chat
```

## 默认账号

| 角色 | 邮箱 | 密码 |
|------|------|------|
| 管理员 | admin@example.com | admin123 |

> 请在生产环境中修改默认密码！

## Token 计费

系统采用精确的 Token 计费方式：

| 模型 | 价格（每 1K Token）|
|------|------------------|
| GPT-3.5-turbo | ¥0.002 |
| GPT-4 | ¥0.03 |

新用户注册赠送 ¥10.00 体验金。

## 常见问题

### 1. WebSocket 无法连接？
- 检查 Nginx 配置是否正确升级了 WebSocket 协议
- 确认防火墙允许 WebSocket 连接

### 2. OpenAI API 调用失败？
- 检查 API Key 是否正确
- 确认网络可以访问 OpenAI
- 检查账户余额是否充足

### 3. 文件上传失败？
- 检查 uploads 目录权限
- 确认文件大小不超过 10MB
- 检查文件类型是否在允许列表中

### 4. 如何更换 AI 模型？
- 在创建会话时选择模型
- 或在管理后台修改 default_model 配置

## 开发计划

- [ ] 支持更多 AI 模型（Claude、Gemini 等）
- [ ] 添加语音输入/输出功能
- [ ] 支持团队协作功能
- [ ] 添加对话分享功能
- [ ] 完善插件系统
- [ ] 移动端 App

## 贡献指南

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License

## 联系方式

如有问题，请通过以下方式联系：
- 提交 GitHub Issue
- 发送邮件至: support@example.com
