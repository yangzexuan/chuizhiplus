<template>
  <div class="action-button-container" :class="containerClass">
    <button
      ref="buttonRef"
      class="action-button"
      :class="[buttonClass, containerClass]"
      @click="toggleMenu"
      @keydown="handleKeydown"
      :aria-expanded="isMenuOpen"
      aria-haspopup="true"
      tabindex="0"
    >
      <span class="action-icon">➕</span>
    </button>

    <!-- 下拉菜单 -->
    <div
      v-if="isMenuOpen"
      ref="menuRef"
      class="action-menu"
      :class="menuClass"
      @click.stop
      @keydown="handleMenuKeydown"
      tabindex="0"
    >
      <div
        class="menu-item"
        data-action="create-folder"
        @click="handleCreateFolder"
        @keydown="handleMenuItemKeydown"
        tabindex="0"
      >
        <span class="menu-icon">📁</span>
        <span class="menu-text">创建文件夹</span>
      </div>
      
      <div
        class="menu-item"
        data-action="create-tab"
        @click="handleCreateTab"
        @keydown="handleMenuItemKeydown"
        tabindex="0"
      >
        <span class="menu-icon">🆕</span>
        <span class="menu-text">打开新页签</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, nextTick } from 'vue';

// Props
interface Props {
  position?: 'bottom-left' | 'bottom-right';
  size?: 'small' | 'medium' | 'large';
}

const props = withDefaults(defineProps<Props>(), {
  position: 'bottom-left',
  size: 'medium'
});

// Emits
interface Emits {
  'create-folder': () => void;
  'create-tab': () => void;
}

const emit = defineEmits<Emits>();

// 响应式数据
const buttonRef = ref<HTMLButtonElement>();
const menuRef = ref<HTMLDivElement>();
const isMenuOpen = ref(false);
const selectedIndex = ref(0);
const menuItems = ref<HTMLElement[]>([]);

// 计算属性
/**
 * 容器样式类
 */
const containerClass = computed(() => ({
  [`position-${props.position}`]: true,
  'responsive': true
}));

/**
 * 按钮样式类
 */
const buttonClass = computed(() => ({
  [`size-${props.size}`]: true,
  'animated': true,
  'mobile': window.innerWidth <= 768
}));

/**
 * 菜单样式类
 */
const menuClass = computed(() => ({
  [`position-${props.position}`]: true,
  'animated': true
}));

// 事件处理
/**
 * 切换菜单显示状态
 */
const toggleMenu = async () => {
  isMenuOpen.value = !isMenuOpen.value;
  
  if (isMenuOpen.value) {
    await nextTick();
    menuItems.value = Array.from(menuRef.value?.querySelectorAll('.menu-item') || []);
    selectedIndex.value = 0;
    updateSelection();
    
    // 聚焦菜单
    if (menuRef.value) {
      menuRef.value.focus();
    }
  }
};

/**
 * 处理创建文件夹操作
 */
const handleCreateFolder = () => {
  emit('create-folder');
  closeMenu();
};

/**
 * 处理创建新标签页操作
 */
const handleCreateTab = () => {
  emit('create-tab');
  closeMenu();
};

/**
 * 关闭菜单
 */
const closeMenu = () => {
  isMenuOpen.value = false;
  selectedIndex.value = 0;
};

/**
 * 处理按钮键盘事件
 */
const handleKeydown = (event: KeyboardEvent) => {
  switch (event.key) {
    case 'Enter':
    case ' ':
      event.preventDefault();
      toggleMenu();
      break;
    case 'Escape':
      if (isMenuOpen.value) {
        closeMenu();
      }
      break;
  }
};

/**
 * 处理菜单键盘事件
 */
const handleMenuKeydown = (event: KeyboardEvent) => {
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault();
      selectedIndex.value = Math.min(selectedIndex.value + 1, menuItems.value.length - 1);
      updateSelection();
      break;
    case 'ArrowUp':
      event.preventDefault();
      selectedIndex.value = Math.max(selectedIndex.value - 1, 0);
      updateSelection();
      break;
    case 'Enter':
      event.preventDefault();
      if (menuItems.value[selectedIndex.value]) {
        const action = menuItems.value[selectedIndex.value].getAttribute('data-action');
        if (action === 'create-folder') {
          handleCreateFolder();
        } else if (action === 'create-tab') {
          handleCreateTab();
        }
      }
      break;
    case 'Escape':
      event.preventDefault();
      closeMenu();
      break;
  }
};

/**
 * 处理菜单项键盘事件
 */
const handleMenuItemKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    const action = (event.target as HTMLElement).getAttribute('data-action');
    if (action === 'create-folder') {
      handleCreateFolder();
    } else if (action === 'create-tab') {
      handleCreateTab();
    }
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
  if (
    isMenuOpen.value &&
    buttonRef.value &&
    menuRef.value &&
    !buttonRef.value.contains(event.target as Node) &&
    !menuRef.value.contains(event.target as Node)
  ) {
    closeMenu();
  }
};

// 生命周期
onMounted(() => {
  document.addEventListener('click', handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
});
</script>

<style scoped>
.action-button-container {
  position: fixed;
  z-index: 1000;
  user-select: none;
}

/* 位置样式 */
.position-bottom-left {
  bottom: 20px;
  left: 20px;
}

.position-bottom-right {
  bottom: 20px;
  right: 20px;
}

/* 按钮样式 */
.action-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border: none;
  border-radius: 50%;
  background: #1a73e8;
  color: white;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(26, 115, 232, 0.4);
  transition: all 0.3s ease;
  outline: none;
  font-size: 24px;
}

.action-button:hover {
  background: #1557b0;
  transform: scale(1.05);
  box-shadow: 0 6px 16px rgba(26, 115, 232, 0.5);
}

.action-button:active {
  transform: scale(0.95);
}

.action-button:focus {
  outline: 2px solid #1a73e8;
  outline-offset: 2px;
}

/* 按钮尺寸 */
.size-small {
  width: 40px;
  height: 40px;
  font-size: 18px;
}

.size-medium {
  width: 56px;
  height: 56px;
  font-size: 24px;
}

.size-large {
  width: 72px;
  height: 72px;
  font-size: 30px;
}

/* 动画效果 */
.animated {
  animation: actionButtonFadeIn 0.3s ease-out;
}

@keyframes actionButtonFadeIn {
  from {
    opacity: 0;
    transform: scale(0.8);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

/* 菜单样式 */
.action-menu {
  position: absolute;
  bottom: 70px;
  left: 0;
  background: #ffffff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  min-width: 160px;
  padding: 8px 0;
  font-size: 14px;
  outline: none;
  animation: actionMenuFadeIn 0.2s ease-out;
}

.position-bottom-right .action-menu {
  left: auto;
  right: 0;
}

@keyframes actionMenuFadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 菜单项样式 */
.menu-item {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  cursor: pointer;
  transition: background-color 0.2s ease;
  border: none;
  background: none;
  width: 100%;
  text-align: left;
  font-size: 14px;
  color: #202124;
}

.menu-item:hover,
.menu-item.selected {
  background-color: #f5f5f5;
}

.menu-item:focus {
  outline: 2px solid #1a73e8;
  outline-offset: -2px;
}

.menu-icon {
  margin-right: 12px;
  font-size: 16px;
  width: 20px;
  text-align: center;
}

.menu-text {
  flex: 1;
  font-weight: 400;
}

/* 响应式设计 */
.responsive {
  /* 响应式样式 */
}

@media (max-width: 768px) {
  .action-button {
    width: 48px;
    height: 48px;
    font-size: 20px;
  }
  
  .action-menu {
    min-width: 140px;
    font-size: 13px;
  }
  
  .menu-item {
    padding: 10px 14px;
  }
  
  .menu-icon {
    font-size: 14px;
    width: 18px;
  }
}

/* 深色主题支持 */
@media (prefers-color-scheme: dark) {
  .action-button {
    background: #1a73e8;
    box-shadow: 0 4px 12px rgba(26, 115, 232, 0.3);
  }
  
  .action-button:hover {
    background: #1557b0;
    box-shadow: 0 6px 16px rgba(26, 115, 232, 0.4);
  }
  
  .action-menu {
    background: #2d2d2d;
    border-color: #404040;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  }
  
  .menu-item {
    color: #e8eaed;
  }
  
  .menu-item:hover,
  .menu-item.selected {
    background-color: #404040;
  }
}

/* 移动设备优化 */
.mobile .action-button {
  width: 52px;
  height: 52px;
  font-size: 22px;
}

/* 高对比度模式 */
@media (prefers-contrast: high) {
  .action-button {
    border: 2px solid #000000;
  }
  
  .action-menu {
    border: 2px solid #000000;
  }
}

/* 减少动画模式 */
@media (prefers-reduced-motion: reduce) {
  .action-button,
  .action-menu,
  .menu-item {
    transition: none;
    animation: none;
  }
}
</style>
