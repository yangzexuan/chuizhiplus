/**
 * 右键菜单相关类型定义
 */

import type { TabTreeNode, Folder } from './folders';
import { ContextMenuAction } from './folders';

/**
 * 右键菜单配置
 */
export interface ContextMenuConfig {
  nodeType: 'tab' | 'folder';
  nodeState: 'bound' | 'unbound';
  availableActions: ContextMenuAction[];
  position: { x: number; y: number };
  theme: 'light' | 'dark' | 'auto';
}

/**
 * 菜单选项
 */
export interface MenuOption {
  id: string;
  label: string;
  icon: string;
  action: ContextMenuAction;
  enabled: boolean;
  visible: boolean;
  separator: boolean;
}

/**
 * 菜单操作处理函数
 */
export type MenuActionHandler = (action: ContextMenuAction, node: TabTreeNode | Folder) => void;

/**
 * 右键菜单属性（扩展版本）
 */
export interface ContextMenuProps {
  visible: boolean;
  position: { x: number; y: number };
  nodeType: 'tab' | 'folder';
  nodeState: 'bound' | 'unbound';
  node: TabTreeNode | Folder;
  config?: ContextMenuConfig;
}

/**
 * 菜单选项配置
 */
export interface MenuOptionsConfig {
  unboundTabOptions: MenuOption[];
  boundTabOptions: MenuOption[];
  folderOptions: MenuOption[];
}

/**
 * 菜单主题配置
 */
export interface MenuThemeConfig {
  light: {
    backgroundColor: string;
    textColor: string;
    borderColor: string;
    hoverColor: string;
  };
  dark: {
    backgroundColor: string;
    textColor: string;
    borderColor: string;
    hoverColor: string;
  };
}
