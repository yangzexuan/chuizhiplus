<template>
  <div class="app">
    <header class="header">
      <h1>Chrome树状标签管理器</h1>
    </header>

    <section class="search-bar">
      <input
        type="text"
        class="search-input"
        placeholder="搜索标签页..."
        v-model="searchQuery"
      />
    </section>

    <!-- 文件夹区域 -->
    <section class="folder-section">
      <FolderView
        :search-query="searchQuery"
        @folder-selected="handleFolderSelected"
        @folder-context-menu="handleFolderContextMenu"
        @folder-drag-start="handleFolderDragStart"
        @folder-drag-end="handleFolderDragEnd"
      />
    </section>

    <main class="main">
      <TreeView />
    </main>

    <footer class="footer">
      <div class="status-info">
        <span class="tab-count">标签页: {{ tabCount }}</span>
        <span class="window-count">窗口: {{ windowCount }}</span>
      </div>
    </footer>

    <!-- 操作按钮 -->
    <ActionButton
      position="bottom-left"
      @create-folder="handleCreateFolder"
      @create-tab="handleCreateTab"
    />

    <!-- 右键菜单 -->
    <ContextMenu
      v-if="contextMenu.node"
      :visible="contextMenu.visible"
      :position="contextMenu.position"
      :node-type="contextMenu.nodeType"
      :node-state="contextMenu.nodeState"
      :node="contextMenu.node"
      @menu-action="handleMenuAction"
      @menu-close="handleMenuClose"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import TreeView from '@/components/TreeView/TreeView.vue';
import FolderView from '@/components/FolderView/FolderView.vue';
import ActionButton from '@/components/ActionButton/ActionButton.vue';
import ContextMenu from '@/components/ContextMenu/ContextMenu.vue';
import { useTabsStore } from '@/stores/tabs';
import { useFoldersStore } from '@/stores/folders';
import { useUIStore } from '@/stores/ui';
import type { Folder, TabTreeNode } from '@/types/folders';
import { ContextMenuAction } from '@/types/folders';

// Stores
const tabsStore = useTabsStore();
const foldersStore = useFoldersStore();
const uiStore = useUIStore();

// 响应式数据
const searchQuery = computed({
  get: () => uiStore.searchQuery,
  set: (value: string) => uiStore.setSearchQuery(value),
});

const tabCount = computed(() => tabsStore.tabCount);
const windowCount = ref(0);

// 右键菜单状态
const contextMenu = ref({
  visible: false,
  position: { x: 0, y: 0 },
  nodeType: 'tab' as 'tab' | 'folder',
  nodeState: 'unbound' as 'bound' | 'unbound',
  node: null as TabTreeNode | Folder | null
});

// 组件挂载
onMounted(() => {
  console.log('Side Panel已加载');
  
  // 初始化数据（后续会从Chrome API获取）
  initializeData();
});

/**
 * 初始化数据
 */
async function initializeData() {
  try {
    // 直接从 Chrome API 获取所有标签页
    const tabs = await chrome.tabs.query({});
    console.log('获取到的标签页数量:', tabs.length);
    
    // 同步到 Store
    await tabsStore.syncAllTabs();
    
    // 加载文件夹数据
    await foldersStore.loadFolders();
    
    // 获取窗口信息
    const windows = await chrome.windows.getAll();
    windowCount.value = windows.length;
    
    // 初始化同步监听器
    tabsStore.initializeSyncListeners();
    
    console.log('✅ 数据初始化完成');
    console.log('标签页数量:', tabsStore.tabCount);
    console.log('树结构:', tabsStore.tabTree);
  } catch (error) {
    console.error('初始化数据失败:', error);
  }
}

// 文件夹事件处理
const handleFolderSelected = (folder: Folder) => {
  console.log('选中文件夹:', folder);
};

const handleFolderContextMenu = (folder: Folder, event: MouseEvent) => {
  event.preventDefault();
  contextMenu.value = {
    visible: true,
    position: { x: event.clientX, y: event.clientY },
    nodeType: 'folder',
    nodeState: 'bound',
    node: folder
  };
};

const handleFolderDragStart = (folder: Folder, event: DragEvent) => {
  console.log('开始拖拽文件夹:', folder);
};

const handleFolderDragEnd = (folder: Folder, event: DragEvent) => {
  console.log('结束拖拽文件夹:', folder);
};

// 操作按钮事件处理
const handleCreateFolder = async () => {
  try {
    const folderName = prompt('请输入文件夹名称:');
    if (folderName && folderName.trim()) {
      await foldersStore.createFolder(folderName.trim());
      console.log('创建文件夹成功:', folderName);
    }
  } catch (error) {
    console.error('创建文件夹失败:', error);
  }
};

const handleCreateTab = async () => {
  try {
    const newTab = await chrome.tabs.create({ url: 'chrome://newtab/' });
    console.log('创建新标签页成功:', newTab);
  } catch (error) {
    console.error('创建新标签页失败:', error);
  }
};

// 右键菜单事件处理
const handleMenuAction = async (action: string, node: TabTreeNode | Folder) => {
  console.log('菜单操作:', action, node);
  
  try {
    switch (action) {
      case ContextMenuAction.COPY:
        // 复制节点逻辑
        console.log('复制节点');
        break;
      case ContextMenuAction.COPY_LINK:
        // 复制链接逻辑
        if ('url' in node) {
          await navigator.clipboard.writeText(node.url);
          console.log('复制链接成功');
        }
        break;
      case ContextMenuAction.PIN_TO:
        // 固定到文件夹逻辑
        console.log('固定到文件夹');
        break;
      case ContextMenuAction.OPEN_NEW_TAB:
        // 新标签页打开逻辑
        if ('url' in node) {
          await chrome.tabs.create({ url: node.url });
          console.log('新标签页打开成功');
        }
        break;
      case ContextMenuAction.MOVE_TO:
        // 移动到文件夹逻辑
        console.log('移动到文件夹');
        break;
      case ContextMenuAction.RENAME:
        // 重命名逻辑
        const newName = prompt('请输入新名称:', 'name' in node ? node.name : node.title);
        if (newName && newName.trim()) {
          if ('name' in node) {
            // 文件夹重命名
            await foldersStore.renameFolder(node.id, newName.trim());
          } else {
            // 节点重命名
            console.log('重命名节点');
          }
        }
        break;
      case ContextMenuAction.DELETE:
        // 删除逻辑
        if ('name' in node) {
          // 删除文件夹
          if (confirm('确定要删除这个文件夹吗？')) {
            await foldersStore.deleteFolder(node.id);
            console.log('删除文件夹成功');
          }
        }
        break;
    }
  } catch (error) {
    console.error('执行菜单操作失败:', error);
  }
  
  handleMenuClose();
};

const handleMenuClose = () => {
  contextMenu.value.visible = false;
};
</script>

<style scoped>
.app {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #ffffff;
  color: #333333;
}

/* 头部 */
.header {
  padding: 12px 16px;
  border-bottom: 1px solid #e0e0e0;
  background-color: #f5f5f5;
}

.header h1 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #202124;
}

/* 搜索栏 */
.search-bar {
  padding: 12px 16px;
  border-bottom: 1px solid #e0e0e0;
  background-color: #ffffff;
}

.search-input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #dadce0;
  border-radius: 4px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s;
}

.search-input:focus {
  border-color: #1a73e8;
  box-shadow: 0 0 0 2px rgba(26, 115, 232, 0.1);
}

.search-input::placeholder {
  color: #80868b;
}

/* 文件夹区域 */
.folder-section {
  border-bottom: 1px solid #e0e0e0;
  background-color: #fafafa;
  max-height: 200px;
  overflow-y: auto;
}

/* 主内容区域 */
.main {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}



/* 底部状态栏 */
.footer {
  padding: 8px 16px;
  border-top: 1px solid #e0e0e0;
  background-color: #f5f5f5;
}

.status-info {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: #5f6368;
}

.tab-count,
.window-count {
  display: inline-flex;
  align-items: center;
}

/* 滚动条样式 */
.main::-webkit-scrollbar {
  width: 8px;
}

.main::-webkit-scrollbar-track {
  background: #f1f1f1;
}

.main::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

.main::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>