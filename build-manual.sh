#!/bin/bash

# Chrome Tree Tab - 手动构建脚本
# 不使用crxjs插件，手动处理Chrome扩展构建

echo "🔨 开始手动构建 Chrome Tree Tab..."

# 清理目录
rm -rf dist-dev
mkdir -p dist-dev

# 使用Vite构建Vue应用
echo "⚙️  使用Vite构建Vue应用..."
npx vite build

# 复制manifest.json
echo "📋 复制manifest.json..."
cp src/manifest.json dist-dev/

# 编译Service Worker
echo "🔧 编译Service Worker..."
if [ -f "src/background/service-worker.ts" ]; then
    npx tsc src/background/service-worker.ts --outDir dist-dev --target es2020 --module es2020 --skipLibCheck
    echo "✅ Service worker编译完成"
fi

# 复制图标文件
echo "🎨 复制图标文件..."
mkdir -p dist-dev/assets/icons
cp -r src/assets/icons/* dist-dev/assets/icons/

# 修复manifest.json中的路径
echo "🔧 修复manifest.json路径..."
sed -i '' 's|"service_worker": "src/background/service-worker.ts"|"service_worker": "service-worker.js"|' dist-dev/manifest.json
sed -i '' 's|"default_path": "sidepanel/index.html"|"default_path": "src/sidepanel/index.html"|' dist-dev/manifest.json

# 添加必要的权限
echo "🔧 添加必要权限..."
sed -i '' 's|"permissions": \[|"permissions": [\n        "activeTab",|' dist-dev/manifest.json

# 移动侧边栏文件到正确位置
echo "📁 移动侧边栏文件..."
mkdir -p dist-dev/sidepanel
cp dist-dev/src/sidepanel/index.html dist-dev/sidepanel/

# 修复侧边栏HTML中的资源路径
echo "🔧 修复侧边栏资源路径..."
sed -i '' 's|src="/assets/|src="./assets/|g' dist-dev/sidepanel/index.html
sed -i '' 's|href="/assets/|href="./assets/|g' dist-dev/sidepanel/index.html

sed -i '' 's|"default_path": "src/sidepanel/index.html"|"default_path": "sidepanel/index.html"|' dist-dev/manifest.json

echo "🎉 手动构建完成！"
echo "📍 构建输出目录: dist-dev/"
echo ""
echo "🔧 在Chrome中加载扩展："
echo "   1. 打开Chrome浏览器"
echo "   2. 访问: chrome://extensions/"
echo "   3. 开启右上角的「开发者模式」"
echo "   4. 点击「加载已解压的扩展程序」"
echo "   5. 选择目录: $(pwd)/dist-dev"
