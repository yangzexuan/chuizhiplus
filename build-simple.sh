#!/bin/bash

# Chrome Tree Tab - 简化构建脚本
# 使用Vite构建，然后修复service worker问题

echo "🔨 开始构建 Chrome Tree Tab..."

# 清理目录
rm -rf dist-dev
mkdir -p dist-dev

# 使用Vite构建
echo "⚙️  使用Vite构建..."
npm run dev &
VITE_PID=$!

# 等待构建完成
sleep 10

# 停止Vite开发服务器
kill $VITE_PID 2>/dev/null || true

# 检查构建结果
if [ -d "dist-dev" ]; then
    echo "✅ Vite构建完成"
    
    # 修复service worker问题
    echo "🔧 修复service worker..."
    
    # 复制正确的service worker文件
    if [ -f "src/background/service-worker.ts" ]; then
        # 编译TypeScript service worker
        npx tsc src/background/service-worker.ts --outDir dist-dev --target es2020 --module es2020 --skipLibCheck
        echo "✅ Service worker编译完成"
    fi
    
    # 修复manifest.json中的service worker路径
    if [ -f "dist-dev/manifest.json" ]; then
        # 使用sed替换service worker路径
        sed -i '' 's/"service_worker": "service-worker-loader.js"/"service_worker": "service-worker.js"/' dist-dev/manifest.json
        echo "✅ Manifest.json修复完成"
    fi
    
    # 删除不需要的文件
    rm -f dist-dev/service-worker-loader.js
    
    echo "🎉 构建完成！"
    echo "📍 构建输出目录: dist-dev/"
    echo ""
    echo "🔧 在Chrome中加载扩展："
    echo "   1. 打开Chrome浏览器"
    echo "   2. 访问: chrome://extensions/"
    echo "   3. 开启右上角的「开发者模式」"
    echo "   4. 点击「加载已解压的扩展程序」"
    echo "   5. 选择目录: $(pwd)/dist-dev"
    
else
    echo "❌ 构建失败"
    exit 1
fi
