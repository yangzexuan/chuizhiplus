#!/bin/bash

# Chrome Tree Tab - 统一构建脚本
# 支持开发和生产两种构建模式

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 打印带颜色的消息
print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# 显示帮助信息
show_help() {
    echo "Chrome Tree Tab 构建脚本"
    echo ""
    echo "用法: $0 [选项]"
    echo ""
    echo "选项:"
    echo "  dev, development    开发构建 (默认)"
    echo "  prod, production    生产构建"
    echo "  clean              清理构建目录"
    echo "  help, -h, --help   显示此帮助信息"
    echo ""
    echo "示例:"
    echo "  $0                  # 开发构建"
    echo "  $0 dev              # 开发构建"
    echo "  $0 prod             # 生产构建"
    echo "  $0 clean            # 清理构建目录"
}

# 清理构建目录
clean_build() {
    print_info "清理构建目录..."
    rm -rf dist-dev dist-prod
    print_success "清理完成"
}

# 开发构建
build_development() {
    print_info "开始开发构建..."
    
    # 清理并创建目录
    rm -rf dist-dev
    mkdir -p dist-dev
    
    # 使用Vite开发构建
    print_info "使用Vite开发构建..."
    npm run dev &
    VITE_PID=$!
    
    # 等待构建完成
    sleep 10
    
    # 停止Vite开发服务器
    kill $VITE_PID 2>/dev/null || true
    wait $VITE_PID 2>/dev/null || true
    
    # 修复service worker
    if [ -f "src/background/service-worker.ts" ]; then
        print_info "编译Service Worker..."
        npx tsc src/background/service-worker.ts \
            --outDir dist-dev \
            --target es2020 \
            --module es2020 \
            --skipLibCheck
    fi
    
    # 修复manifest.json
    if [ -f "dist-dev/manifest.json" ]; then
        print_info "修复Manifest.json..."
        sed -i '' 's/"service_worker": "service-worker-loader.js"/"service_worker": "service-worker.js"/' dist-dev/manifest.json
        rm -f dist-dev/service-worker-loader.js
    fi
    
    print_success "开发构建完成！输出目录: dist-dev/"
}

# 生产构建
build_production() {
    print_info "开始生产构建..."
    
    # 清理并创建目录
    rm -rf dist-prod
    mkdir -p dist-prod
    
    # 检查依赖
    if [ ! -d "node_modules" ]; then
        print_warning "依赖未安装，正在安装..."
        npm install
    fi
    
    # 尝试生产构建
    print_info "使用Vite生产构建..."
    if npm run build:prod 2>/dev/null; then
        print_success "Vite生产构建成功"
        cp -r dist-dev/* dist-prod/
    else
        print_warning "Vite生产构建失败，使用开发构建..."
        # 使用开发构建作为备选
        npm run dev &
        VITE_PID=$!
        sleep 15
        kill $VITE_PID 2>/dev/null || true
        wait $VITE_PID 2>/dev/null || true
        cp -r dist-dev/* dist-prod/
    fi
    
    # 生产环境优化
    print_info "生产环境优化..."
    
    # 编译Service Worker
    if [ -f "src/background/service-worker.ts" ]; then
        npx tsc src/background/service-worker.ts \
            --outDir dist-prod \
            --target es2020 \
            --module es2020 \
            --skipLibCheck \
            --removeComments
    fi
    
    # 修复manifest.json
    if [ -f "dist-prod/manifest.json" ]; then
        sed -i '' 's/"service_worker": "service-worker-loader.js"/"service_worker": "service-worker.js"/' dist-prod/manifest.json
        sed -i '' 's/"version": "0.1.0"/"version": "0.1.0-prod"/' dist-prod/manifest.json
        rm -f dist-prod/service-worker-loader.js
    fi
    
    # 清理开发文件
    rm -f dist-prod/**/*.map 2>/dev/null || true
    
    # 生成构建信息
    cat > dist-prod/build-info.json << EOF
{
    "buildTime": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
    "buildVersion": "0.1.0-prod",
    "nodeVersion": "$(node --version)",
    "npmVersion": "$(npm --version)",
    "buildType": "production"
}
EOF
    
    # 验证构建
    print_info "验证构建产物..."
    REQUIRED_FILES=(
        "manifest.json"
        "service-worker.js"
        "sidepanel/index.html"
    )
    
    for file in "${REQUIRED_FILES[@]}"; do
        if [ ! -f "dist-prod/$file" ]; then
            print_error "缺少必需文件: $file"
            exit 1
        fi
    done
    
    BUILD_SIZE=$(du -sh dist-prod | cut -f1)
    print_success "生产构建完成！输出目录: dist-prod/ (大小: $BUILD_SIZE)"
}

# 主函数
main() {
    case "${1:-dev}" in
        "dev"|"development")
            build_development
            ;;
        "prod"|"production")
            build_production
            ;;
        "clean")
            clean_build
            ;;
        "help"|"-h"|"--help")
            show_help
            ;;
        *)
            print_error "未知选项: $1"
            show_help
            exit 1
            ;;
    esac
}

# 运行主函数
main "$@"
