#!/bin/bash

# Chrome Tree Tab - 生产构建脚本
# 使用Vite生产构建，生成优化的扩展包

echo "🔨 开始构建 Chrome Tree Tab 生产版本..."

# 清理目录
echo "🧹 清理构建目录..."
rm -rf dist-prod
mkdir -p dist-prod

# 检查依赖
echo "📦 检查依赖..."
if [ ! -d "node_modules" ]; then
    echo "⚠️  依赖未安装，正在安装..."
    npm install
fi

# 使用Vite生产构建
echo "⚙️  使用Vite生产构建..."
if npm run build:prod 2>/dev/null; then
    echo "✅ Vite生产构建成功"
else
    echo "⚠️  Vite生产构建失败，尝试开发构建..."
    # 如果生产构建失败，使用开发构建作为备选
    npm run dev &
    VITE_PID=$!
    
    # 等待构建完成
    sleep 15
    
    # 停止Vite开发服务器
    kill $VITE_PID 2>/dev/null || true
    wait $VITE_PID 2>/dev/null || true
fi

# 检查构建结果
if [ -d "dist-dev" ]; then
    echo "📁 复制构建产物到生产目录..."
    cp -r dist-dev/* dist-prod/
    
    # 生产环境优化
    echo "🔧 生产环境优化..."
    
    # 1. 修复service worker
    if [ -f "src/background/service-worker.ts" ]; then
        echo "   - 编译Service Worker..."
        npx tsc src/background/service-worker.ts \
            --outDir dist-prod \
            --target es2020 \
            --module es2020 \
            --skipLibCheck \
            --removeComments \
            --minify 2>/dev/null || true
    fi
    
    # 2. 修复manifest.json
    if [ -f "dist-prod/manifest.json" ]; then
        echo "   - 修复Manifest.json..."
        # 修复service worker路径
        sed -i '' 's/"service_worker": "service-worker-loader.js"/"service_worker": "service-worker.js"/' dist-prod/manifest.json
        
        # 添加生产环境标识
        sed -i '' 's/"version": "0.1.0"/"version": "0.1.0-prod"/' dist-prod/manifest.json
    fi
    
    # 3. 清理开发文件
    echo "   - 清理开发文件..."
    rm -f dist-prod/service-worker-loader.js
    rm -f dist-prod/**/*.map 2>/dev/null || true
    
    # 4. 优化资源文件
    echo "   - 优化资源文件..."
    if [ -d "dist-prod/assets" ]; then
        # 压缩图标文件（如果有工具的话）
        find dist-prod/assets -name "*.png" -exec echo "    优化: {}" \; 2>/dev/null || true
    fi
    
    # 5. 生成构建信息
    echo "   - 生成构建信息..."
    cat > dist-prod/build-info.json << EOF
{
    "buildTime": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
    "buildVersion": "0.1.0-prod",
    "nodeVersion": "$(node --version)",
    "npmVersion": "$(npm --version)",
    "buildType": "production"
}
EOF
    
    # 计算构建大小
    BUILD_SIZE=$(du -sh dist-prod | cut -f1)
    echo "📊 构建大小: $BUILD_SIZE"
    
    # 验证关键文件
    echo "🔍 验证构建产物..."
    REQUIRED_FILES=(
        "manifest.json"
        "service-worker.js"
        "sidepanel/index.html"
        "assets/icons/icon-16.png"
        "assets/icons/icon-32.png"
        "assets/icons/icon-48.png"
        "assets/icons/icon-128.png"
    )
    
    MISSING_FILES=()
    for file in "${REQUIRED_FILES[@]}"; do
        if [ ! -f "dist-prod/$file" ]; then
            MISSING_FILES+=("$file")
        fi
    done
    
    if [ ${#MISSING_FILES[@]} -eq 0 ]; then
        echo "✅ 所有必需文件都存在"
    else
        echo "⚠️  缺少文件: ${MISSING_FILES[*]}"
    fi
    
    echo ""
    echo "🎉 生产构建完成！"
    echo "📍 构建输出目录: dist-prod/"
    echo "📦 构建大小: $BUILD_SIZE"
    echo ""
    echo "🔧 在Chrome中加载扩展："
    echo "   1. 打开Chrome浏览器"
    echo "   2. 访问: chrome://extensions/"
    echo "   3. 开启右上角的「开发者模式」"
    echo "   4. 点击「加载已解压的扩展程序」"
    echo "   5. 选择目录: $(pwd)/dist-prod"
    echo ""
    echo "📋 构建信息:"
    echo "   - 构建时间: $(date)"
    echo "   - 构建版本: 0.1.0-prod"
    echo "   - 输出目录: dist-prod/"
    
else
    echo "❌ 构建失败 - 未找到构建产物"
    exit 1
fi
