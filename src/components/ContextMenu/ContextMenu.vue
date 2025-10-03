<template>
  <div
    v-if="visible"
    class="context-menu"
    :style="menuStyle"
    @click.stop
    @keydown="handleKeydown"
    tabindex="0"
  >
    <!-- 游离态节点菜单 -->
    <template v-if="nodeType === 'tab' && nodeState === 'unbound'">
      <div class="menu-item" data-action="copy" @click="handleAction('copy')">
        <span class="menu-icon">📋</span>
        <span class="menu-text">复制</span>
      </div>
      <div class="menu-item" data-action="copy-link" @click="handleAction('copy-link')">
        <span class="menu-icon">🔗</span>
        <span class="menu-text">复制链接</span>
      </div>
      <div class="menu-item" data-action="pin-to" @click="handleAction('pin-to')">
        <span class="menu-icon">📌</span>
        <span class="menu-text">固定到</span>
      </div>
    </template>

    <!-- 绑定态节点菜单 -->
    <template v-if="nodeType === 'tab' && nodeState === 'bound'">
      <div class="menu-item" data-action="open-new-tab" @click="handleAction('open-new-tab')">
        <span class="menu-icon">🆕</span>
        <span class="menu-text">新标签页打开</span>
      </div>
      <div class="menu-item" data-action="copy-link" @click="handleAction('copy-link')">
        <span class="menu-icon">🔗</span>
        <span class="menu-text">复制链接</span>
      </div>
      <div class="menu-item" data-action="move-to" @click="handleAction('move-to')">
        <span class="menu-icon">📁</span>
        <span class="menu-text">移动到</span>
      </div>
      <div class="menu-item" data-action="rename" @click="handleAction('rename')">
        <span class="menu-icon">✏️</span>
        <span class="menu-text">改名</span>
      </div>
    </template>

    <!-- 文件夹菜单 -->
    <template v-if="nodeType === 'folder'">
      <div class="menu-item" data-action="rename" @click="handleAction('rename')">
        <span class="menu-icon">✏️</span>
        <span class="menu-text">重命名</span>
      </div>
      <div class="menu-item" data-action="move-to" @click="handleAction('move-to')">
        <span class="menu-icon">📁</span>
        <span class="menu-text">移动到</span>
      </div>
      <div class="menu-item" data-action="delete" @click="handleAction('delete')">
        <span class="menu-icon">🗑️</span>
        <span class="menu-text">删除</span>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, nextTick } from 'vue';
import { ContextMenuAction } from '@/types/folders';
import type { TabTreeNode, Folder } from '@/types/folders';

// Props
interface Props {
  visible: boolean;
  position: { x: number; y: number };
  nodeType: 'tab' | 'folder';
  nodeState: 'bound' | 'unbound';
  node: TabTreeNode | Folder;
}

const props = defineProps<Props>();

// Emits
interface Emits {
  'menu-action': (action: string, node: TabTreeNode | Folder) => void;
  'menu-close': () => void;
}

const emit = defineEmits<Emits>();

// 响应式数据
const menuRef = ref<HTMLElement>();
const selectedIndex = ref(0);
const menuItems = ref<HTMLElement[]>([]);

// 计算属性
/**
 * 菜单样式
 */
const menuStyle = computed(() => {
  const { x, y } = props.position;
  return {
    left: `${x}px`,
    top: `${y}px`,
    position: 'fixed',
    zIndex: 9999
  };
});

// 事件处理
/**
 * 处理菜单项点击
 */
const handleAction = (action: string) => {
  emit('menu-action', action, props.node);
  emit('menu-close');
};

/**
 * 处理键盘导航
 */
const handleKeydown = async (event: KeyboardEvent) => {
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault();
      selectedIndex.value = Math.min(selectedIndex.value + 1, menuItems.value.length - 1);
      await nextTick();
      updateSelection();
      break;
    case 'ArrowUp':
      event.preventDefault();
      selectedIndex.value = Math.max(selectedIndex.value - 1, 0);
      await nextTick();
      updateSelection();
      break;
    case 'Enter':
      event.preventDefault();
      if (menuItems.value[selectedIndex.value]) {
        const action = menuItems.value[selectedIndex.value].getAttribute('data-action');
        if (action) {
          handleAction(action);
        }
      }
      break;
    case 'Escape':
      event.preventDefault();
      emit('menu-close');
      break;
  }
};

/**
 * 更新选中状态
 */
const updateSelection = () => {
  menuItems.value.forEach((item, index) => {
    if (index === selectedIndex.value) {
      item.classList.add('selected');
    } else {
      item.classList.remove('selected');
    }
  });
};

/**
 * 点击外部关闭菜单
 */
const handleClickOutside = (event: MouseEvent) => {
  if (menuRef.value && !menuRef.value.contains(event.target as Node)) {
    emit('menu-close');
  }
};

// 生命周期
onMounted(async () => {
  // 聚焦菜单
  await nextTick();
  if (menuRef.value) {
    menuRef.value.focus();
  }
  
  // 获取菜单项
  await nextTick();
  menuItems.value = Array.from(menuRef.value?.querySelectorAll('.menu-item') || []);
  
  // 添加点击外部关闭监听器
  document.addEventListener('click', handleClickOutside);
  
  // 初始化选中状态
  updateSelection();
});

onUnmounted(() => {
  // 移除监听器
  document.removeEventListener('click', handleClickOutside);
});
</script>

<style scoped>
.context-menu {
  background: #ffffff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  min-width: 160px;
  padding: 4px 0;
  font-size: 14px;
  outline: none;
  user-select: none;
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  cursor: pointer;
  transition: background-color 0.2s ease;
  position: relative;
}

.menu-item:hover,
.menu-item.selected {
  background-color: #f5f5f5;
}

.menu-item:active {
  background-color: #e0e0e0;
}

.menu-icon {
  margin-right: 8px;
  font-size: 16px;
  width: 20px;
  text-align: center;
}

.menu-text {
  flex: 1;
  color: #202124;
  font-weight: 400;
}

/* 分隔线 */
.menu-item:not(:last-child)::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 12px;
  right: 12px;
  height: 1px;
  background-color: #e0e0e0;
}

/* 深色主题支持 */
@media (prefers-color-scheme: dark) {
  .context-menu {
    background: #2d2d2d;
    border-color: #404040;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  }
  
  .menu-item:hover,
  .menu-item.selected {
    background-color: #404040;
  }
  
  .menu-item:active {
    background-color: #505050;
  }
  
  .menu-text {
    color: #e8eaed;
  }
  
  .menu-item:not(:last-child)::after {
    background-color: #404040;
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .context-menu {
    min-width: 140px;
    font-size: 13px;
  }
  
  .menu-item {
    padding: 6px 10px;
  }
  
  .menu-icon {
    font-size: 14px;
    width: 18px;
  }
}

/* 动画效果 */
.context-menu {
  animation: contextMenuFadeIn 0.15s ease-out;
}

@keyframes contextMenuFadeIn {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

/* 键盘导航样式 */
.menu-item:focus {
  outline: 2px solid #1a73e8;
  outline-offset: -2px;
}

/* 禁用状态 */
.menu-item.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.menu-item.disabled:hover {
  background-color: transparent;
}
</style>
