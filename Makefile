# Chrome Tree Tab Manager - Makefile
# 提供便捷的构建和管理命令

# 项目信息
PROJECT_NAME = chrome-tree-tab-manager
VERSION = 0.1.0
NODE_VERSION = $(shell node --version)
NPM_VERSION = $(shell npm --version)

# 目录定义
DIST_DEV = dist-dev
DIST_PROD = dist-prod
SRC_DIR = src
BUILD_DIRS = $(DIST_DEV) $(DIST_PROD)

# 颜色定义
RED = \033[0;31m
GREEN = \033[0;32m
YELLOW = \033[1;33m
BLUE = \033[0;34m
NC = \033[0m # No Color

# 默认目标
.DEFAULT_GOAL := help

# 帮助信息
.PHONY: help
help: ## 显示帮助信息
	@echo "$(BLUE)Chrome Tree Tab Manager - 构建系统$(NC)"
	@echo ""
	@echo "$(YELLOW)可用命令:$(NC)"
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  $(GREEN)%-15s$(NC) %s\n", $$1, $$2}' $(MAKEFILE_LIST)
	@echo ""
	@echo "$(YELLOW)项目信息:$(NC)"
	@echo "  项目名称: $(PROJECT_NAME)"
	@echo "  版本: $(VERSION)"
	@echo "  Node版本: $(NODE_VERSION)"
	@echo "  NPM版本: $(NPM_VERSION)"
	@echo ""

# 开发相关命令
.PHONY: install
install: ## 安装依赖
	@echo "$(BLUE)📦 安装项目依赖...$(NC)"
	npm install
	@echo "$(GREEN)✅ 依赖安装完成$(NC)"

.PHONY: dev
dev: ## 开发构建
	@echo "$(BLUE)🔨 开始开发构建...$(NC)"
	@./build-manual.sh
	@echo "$(GREEN)✅ 开发构建完成！输出目录: $(DIST_DEV)/$(NC)"

.PHONY: build
build: ## 生产构建
	@echo "$(BLUE)🔨 开始生产构建...$(NC)"
	@./build.sh prod
	@echo "$(GREEN)✅ 生产构建完成！输出目录: $(DIST_PROD)/$(NC)"

.PHONY: clean
clean: ## 清理构建目录
	@echo "$(BLUE)🧹 清理构建目录...$(NC)"
	@./build.sh clean
	@echo "$(GREEN)✅ 清理完成$(NC)"

# 测试相关命令
.PHONY: test
test: ## 运行测试
	@echo "$(BLUE)🧪 运行测试...$(NC)"
	npm test
	@echo "$(GREEN)✅ 测试完成$(NC)"

.PHONY: test-ui
test-ui: ## 运行测试UI
	@echo "$(BLUE)🧪 启动测试UI...$(NC)"
	npm run test:ui
	@echo "$(GREEN)✅ 测试UI启动$(NC)"

.PHONY: type-check
type-check: ## 类型检查
	@echo "$(BLUE)🔍 运行TypeScript类型检查...$(NC)"
	npm run type-check
	@echo "$(GREEN)✅ 类型检查完成$(NC)"

.PHONY: lint
lint: ## 代码检查
	@echo "$(BLUE)🔍 运行代码检查...$(NC)"
	npm run lint
	@echo "$(GREEN)✅ 代码检查完成$(NC)"

# 开发服务器
.PHONY: serve
serve: ## 启动开发服务器
	@echo "$(BLUE)🚀 启动开发服务器...$(NC)"
	@echo "$(YELLOW)提示: 使用 Ctrl+C 停止服务器$(NC)"
	npm run dev

.PHONY: preview
preview: ## 预览构建结果
	@echo "$(BLUE)👀 预览构建结果...$(NC)"
	npm run preview

# 构建验证
.PHONY: verify-dev
verify-dev: ## 验证开发构建
	@echo "$(BLUE)🔍 验证开发构建...$(NC)"
	@if [ ! -d "$(DIST_DEV)" ]; then \
		echo "$(RED)❌ 开发构建目录不存在$(NC)"; \
		exit 1; \
	fi
	@if [ ! -f "$(DIST_DEV)/manifest.json" ]; then \
		echo "$(RED)❌ manifest.json 不存在$(NC)"; \
		exit 1; \
	fi
	@if [ ! -f "$(DIST_DEV)/service-worker.js" ]; then \
		echo "$(RED)❌ service-worker.js 不存在$(NC)"; \
		exit 1; \
	fi
	@echo "$(GREEN)✅ 开发构建验证通过$(NC)"

.PHONY: verify-prod
verify-prod: ## 验证生产构建
	@echo "$(BLUE)🔍 验证生产构建...$(NC)"
	@if [ ! -d "$(DIST_PROD)" ]; then \
		echo "$(RED)❌ 生产构建目录不存在$(NC)"; \
		exit 1; \
	fi
	@if [ ! -f "$(DIST_PROD)/manifest.json" ]; then \
		echo "$(RED)❌ manifest.json 不存在$(NC)"; \
		exit 1; \
	fi
	@if [ ! -f "$(DIST_PROD)/service-worker.js" ]; then \
		echo "$(RED)❌ service-worker.js 不存在$(NC)"; \
		exit 1; \
	fi
	@if [ ! -f "$(DIST_PROD)/build-info.json" ]; then \
		echo "$(RED)❌ build-info.json 不存在$(NC)"; \
		exit 1; \
	fi
	@echo "$(GREEN)✅ 生产构建验证通过$(NC)"

# 打包相关
.PHONY: package-dev
package-dev: dev ## 打包开发版本
	@echo "$(BLUE)📦 打包开发版本...$(NC)"
	@cd $(DIST_DEV) && zip -r ../$(PROJECT_NAME)-dev-$(VERSION).zip .
	@echo "$(GREEN)✅ 开发版本打包完成: $(PROJECT_NAME)-dev-$(VERSION).zip$(NC)"

.PHONY: package-prod
package-prod: build ## 打包生产版本
	@echo "$(BLUE)📦 打包生产版本...$(NC)"
	@cd $(DIST_PROD) && zip -r ../$(PROJECT_NAME)-prod-$(VERSION).zip .
	@echo "$(GREEN)✅ 生产版本打包完成: $(PROJECT_NAME)-prod-$(VERSION).zip$(NC)"

# 部署相关
.PHONY: deploy-check
deploy-check: build verify-prod ## 部署前检查
	@echo "$(BLUE)🔍 执行部署前检查...$(NC)"
	@echo "$(GREEN)✅ 部署前检查通过$(NC)"
	@echo "$(YELLOW)📋 部署清单:$(NC)"
	@echo "  - 构建目录: $(DIST_PROD)/"
	@echo "  - 构建大小: $$(du -sh $(DIST_PROD) | cut -f1)"
	@echo "  - 文件数量: $$(find $(DIST_PROD) -type f | wc -l)"

# 信息显示
.PHONY: info
info: ## 显示项目信息
	@echo "$(BLUE)📋 项目信息$(NC)"
	@echo "  项目名称: $(PROJECT_NAME)"
	@echo "  版本: $(VERSION)"
	@echo "  Node版本: $(NODE_VERSION)"
	@echo "  NPM版本: $(NPM_VERSION)"
	@echo ""
	@echo "$(YELLOW)构建目录:$(NC)"
	@if [ -d "$(DIST_DEV)" ]; then \
		echo "  开发构建: $(DIST_DEV)/ ($$(du -sh $(DIST_DEV) | cut -f1))"; \
	else \
		echo "  开发构建: 未构建"; \
	fi
	@if [ -d "$(DIST_PROD)" ]; then \
		echo "  生产构建: $(DIST_PROD)/ ($$(du -sh $(DIST_PROD) | cut -f1))"; \
	else \
		echo "  生产构建: 未构建"; \
	fi

.PHONY: status
status: ## 显示构建状态
	@echo "$(BLUE)📊 构建状态$(NC)"
	@echo ""
	@echo "$(YELLOW)开发构建 ($(DIST_DEV)/):$(NC)"
	@if [ -d "$(DIST_DEV)" ]; then \
		echo "  ✅ 目录存在"; \
		echo "  📁 文件数量: $$(find $(DIST_DEV) -type f | wc -l)"; \
		echo "  📏 目录大小: $$(du -sh $(DIST_DEV) | cut -f1)"; \
		if [ -f "$(DIST_DEV)/manifest.json" ]; then \
			echo "  ✅ manifest.json 存在"; \
		else \
			echo "  ❌ manifest.json 缺失"; \
		fi; \
		if [ -f "$(DIST_DEV)/service-worker.js" ]; then \
			echo "  ✅ service-worker.js 存在"; \
		else \
			echo "  ❌ service-worker.js 缺失"; \
		fi; \
	else \
		echo "  ❌ 目录不存在"; \
	fi
	@echo ""
	@echo "$(YELLOW)生产构建 ($(DIST_PROD)/):$(NC)"
	@if [ -d "$(DIST_PROD)" ]; then \
		echo "  ✅ 目录存在"; \
		echo "  📁 文件数量: $$(find $(DIST_PROD) -type f | wc -l)"; \
		echo "  📏 目录大小: $$(du -sh $(DIST_PROD) | cut -f1)"; \
		if [ -f "$(DIST_PROD)/manifest.json" ]; then \
			echo "  ✅ manifest.json 存在"; \
		else \
			echo "  ❌ manifest.json 缺失"; \
		fi; \
		if [ -f "$(DIST_PROD)/service-worker.js" ]; then \
			echo "  ✅ service-worker.js 存在"; \
		else \
			echo "  ❌ service-worker.js 缺失"; \
		fi; \
		if [ -f "$(DIST_PROD)/build-info.json" ]; then \
			echo "  ✅ build-info.json 存在"; \
		else \
			echo "  ❌ build-info.json 缺失"; \
		fi; \
	else \
		echo "  ❌ 目录不存在"; \
	fi

# 快速命令组合
.PHONY: setup
setup: install ## 项目初始化
	@echo "$(GREEN)✅ 项目初始化完成$(NC)"

.PHONY: full-build
full-build: clean build verify-prod ## 完整构建流程
	@echo "$(GREEN)✅ 完整构建流程完成$(NC)"

.PHONY: release
release: clean build verify-prod package-prod ## 发布准备
	@echo "$(GREEN)✅ 发布准备完成$(NC)"
	@echo "$(YELLOW)📦 发布包: $(PROJECT_NAME)-prod-$(VERSION).zip$(NC)"

# 清理所有构建产物
.PHONY: clean-all
clean-all: clean ## 清理所有文件
	@echo "$(BLUE)🧹 清理所有构建产物...$(NC)"
	@rm -f *.zip
	@rm -f $(PROJECT_NAME)-*.zip
	@echo "$(GREEN)✅ 所有构建产物已清理$(NC)"

# 显示Chrome加载指南
.PHONY: chrome-guide
chrome-guide: ## 显示Chrome加载指南
	@echo "$(BLUE)🔧 Chrome扩展加载指南$(NC)"
	@echo ""
	@echo "$(YELLOW)开发版本加载:$(NC)"
	@echo "  1. 运行: make dev"
	@echo "  2. 打开Chrome浏览器"
	@echo "  3. 访问: chrome://extensions/"
	@echo "  4. 开启「开发者模式」"
	@echo "  5. 点击「加载已解压的扩展程序」"
	@echo "  6. 选择目录: $(DIST_DEV)/"
	@echo ""
	@echo "$(YELLOW)生产版本加载:$(NC)"
	@echo "  1. 运行: make build"
	@echo "  2. 打开Chrome浏览器"
	@echo "  3. 访问: chrome://extensions/"
	@echo "  4. 开启「开发者模式」"
	@echo "  5. 点击「加载已解压的扩展程序」"
	@echo "  6. 选择目录: $(DIST_PROD)/"
	@echo ""
	@echo "$(YELLOW)或者使用打包版本:$(NC)"
	@echo "  1. 运行: make package-prod"
	@echo "  2. 解压: $(PROJECT_NAME)-prod-$(VERSION).zip"
	@echo "  3. 在Chrome中加载解压后的目录"
