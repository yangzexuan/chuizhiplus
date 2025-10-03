<template>
  <div 
    class="folder-item"
    :class="{
      'folder-level-0': level === 0,
      'folder-level-1': level === 1,
      'folder-level-2': level === 2,
      'folder-level-3': level === 3,
      'selected': isSelected,
      'dragging': isDragging
    }"
    :style="{ paddingLeft: (level * 16 + 8) + 'px' }"
    @click="handleClick"
    @contextmenu="handleContextMenu"
    @dragstart="handleDragStart"
    @dragend="handleDragEnd"
    draggable="true"
  >
    <!-- 展开/折叠按钮 -->
    <button 
      v-if="hasChildren"
      class="expand-button"
      :class="{ 'expanded': isExpanded }"
      @click.stop="toggleExpanded"
    >
      <span class="expand-icon">{{ isExpanded ? '▼' : '▶' }}</span>
    </button>
    
    <!-- 文件夹图标 -->
    <div class="folder-icon">
      <span class="icon">📁</span>
    </div>
    
    <!-- 文件夹信息 -->
    <div class="folder-info">
      <div class="folder-name">
        <span v-if="searchQuery && highlightedName" v-html="highlightedName"></span>
        <span v-else>{{ folder.name }}</span>
      </div>
      
      <!-- 文件夹状态指示器 -->
      <div v-if="boundNodesCount > 0" class="folder-status">
        <span class="bound-count">{{ boundNodesCount }}</span>
        <span class="status-text">个标签页</span>
      </div>
    </div>
    
    <!-- 子文件夹 -->
    <div v-if="hasChildren && isExpanded" class="folder-children">
      <FolderItem
        v-for="child in folder.children"
        :key="child.id"
        :folder="child"
        :search-query="searchQuery"
        :level="level + 1"
        @click="(folder) => $emit('click', folder)"
        @contextmenu="(folder, event) => $emit('contextmenu', folder, event)"
        @dragstart="(folder, event) => $emit('dragstart', folder, event)"
        @dragend="(folder, event) => $emit('dragend', folder, event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { Folder } from '@/types/folders';

// Props
interface Props {
  folder: Folder;
  searchQuery?: string;
  level?: number;
}

const props = withDefaults(defineProps<Props>(), {
  searchQuery: '',
  level: 0
});

// Emits
interface Emits {
  'click': (folder: Folder) => void;
  'contextmenu': (folder: Folder, event: MouseEvent) => void;
  'dragstart': (folder: Folder, event: DragEvent) => void;
  'dragend': (folder: Folder, event: DragEvent) => void;
}

const emit = defineEmits<Emits>();

// 响应式数据
const isExpanded = ref(true);
const isSelected = ref(false);
const isDragging = ref(false);

// 计算属性
/**
 * 是否有子文件夹
 */
const hasChildren = computed(() => props.folder.children.length > 0);

/**
 * 绑定的节点数量
 */
const boundNodesCount = computed(() => props.folder.boundNodes.length);

/**
 * 高亮显示的文件夹名称
 */
const highlightedName = computed(() => {
  if (!props.searchQuery.trim()) {
    return null;
  }
  
  const query = props.searchQuery.toLowerCase();
  const name = props.folder.name;
  const index = name.toLowerCase().indexOf(query);
  
  if (index === -1) {
    return null;
  }
  
  const before = name.substring(0, index);
  const match = name.substring(index, index + query.length);
  const after = name.substring(index + query.length);
  
  return `${before}<span class="highlighted-text">${match}</span>${after}`;
});

// 事件处理
/**
 * 处理文件夹点击事件
 */
const handleClick = () => {
  isSelected.value = !isSelected.value;
  emit('click', props.folder);
};

/**
 * 处理文件夹右键菜单事件
 */
const handleContextMenu = (event: MouseEvent) => {
  event.preventDefault();
  emit('contextmenu', props.folder, event);
};

/**
 * 处理文件夹拖拽开始事件
 */
const handleDragStart = (event: DragEvent) => {
  isDragging.value = true;
  
  // 设置拖拽数据
  if (event.dataTransfer) {
    event.dataTransfer.setData('text/plain', props.folder.id);
    event.dataTransfer.effectAllowed = 'move';
  }
  
  emit('dragstart', props.folder, event);
};

/**
 * 处理文件夹拖拽结束事件
 */
const handleDragEnd = (event: DragEvent) => {
  isDragging.value = false;
  emit('dragend', props.folder, event);
};

/**
 * 切换展开/折叠状态
 */
const toggleExpanded = () => {
  isExpanded.value = !isExpanded.value;
};
</script>

<style scoped>
.folder-item {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  margin: 2px 0;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
  position: relative;
}

.folder-item:hover {
  background-color: #f5f5f5;
}

.folder-item.selected {
  background-color: #e3f2fd;
  border: 1px solid #2196f3;
}

.folder-item.dragging {
  opacity: 0.5;
  transform: rotate(2deg);
}

/* 层级样式 */
.folder-level-0 {
  font-weight: 500;
}

.folder-level-1 {
  font-size: 14px;
}

.folder-level-2 {
  font-size: 13px;
  opacity: 0.9;
}

.folder-level-3 {
  font-size: 12px;
  opacity: 0.8;
}

/* 展开按钮 */
.expand-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border: none;
  background: none;
  cursor: pointer;
  margin-right: 4px;
  border-radius: 2px;
  transition: background-color 0.2s ease;
}

.expand-button:hover {
  background-color: #e0e0e0;
}

.expand-icon {
  font-size: 10px;
  color: #5f6368;
  transition: transform 0.2s ease;
}

.expand-button.expanded .expand-icon {
  transform: rotate(0deg);
}

/* 文件夹图标 */
.folder-icon {
  display: flex;
  align-items: center;
  margin-right: 8px;
}

.icon {
  font-size: 16px;
}

/* 文件夹信息 */
.folder-info {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
}

.folder-name {
  flex: 1;
  font-size: 14px;
  color: #202124;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.highlighted-text {
  background-color: #ffeb3b;
  color: #000;
  font-weight: bold;
  padding: 1px 2px;
  border-radius: 2px;
}

/* 文件夹状态 */
.folder-status {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #5f6368;
  margin-left: 8px;
}

.bound-count {
  background-color: #2196f3;
  color: white;
  padding: 2px 6px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 500;
  min-width: 16px;
  text-align: center;
}

.status-text {
  font-size: 11px;
}

/* 子文件夹容器 */
.folder-children {
  margin-left: 0;
}

/* 深色主题支持 */
@media (prefers-color-scheme: dark) {
  .folder-item:hover {
    background-color: #404040;
  }
  
  .folder-item.selected {
    background-color: #1e3a5f;
    border-color: #4fc3f7;
  }
  
  .folder-name {
    color: #e8eaed;
  }
  
  .expand-button:hover {
    background-color: #505050;
  }
  
  .expand-icon {
    color: #9aa0a6;
  }
  
  .folder-status {
    color: #9aa0a6;
  }
  
  .highlighted-text {
    background-color: #ffc107;
    color: #000;
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .folder-item {
    padding: 6px 8px;
  }
  
  .folder-name {
    font-size: 13px;
  }
  
  .folder-status {
    font-size: 11px;
  }
  
  .bound-count {
    font-size: 10px;
    padding: 1px 4px;
  }
}
</style>
