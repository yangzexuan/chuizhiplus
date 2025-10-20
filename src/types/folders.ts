/**
 * 文件夹相关类型定义
 */

import type { TabTreeNode } from './tabs';

// 重新导出TabTreeNode类型
export type { TabTreeNode };

// 重新导出SerializedFolder类型（避免冲突）
export type { SerializedFolder as SerializedFolderType };

/**
 * 文件夹接口
 */
export interface Folder {
  id: string;
  name: string;
  parentId?: string;
  children: Folder[];
  boundNodes: TabTreeNode[];
  createdAt: number;
  updatedAt: number;
}

/**
 * 节点绑定关系
 */
export interface NodeBinding {
  nodeId: string;
  folderId: string;
  boundAt: number;
}

/**
 * 文件夹层级结构
 */
export interface FolderHierarchy {
  rootFolders: Folder[];
  nodeBindings: Map<string, string>; // nodeId -> folderId
}

/**
 * 节点绑定状态枚举
 */
export enum NodeBindingState {
  BOUND = 'bound',
  UNBOUND = 'unbound'
}

/**
 * 右键菜单操作枚举
 */
export enum ContextMenuAction {
  COPY = 'copy',
  COPY_LINK = 'copy-link',
  PIN_TO = 'pin-to',
  OPEN_NEW_TAB = 'open-new-tab',
  MOVE_TO = 'move-to',
  RENAME = 'rename',
  DELETE = 'delete'
}

/**
 * 右键菜单属性
 */
export interface ContextMenuProps {
  visible: boolean;
  position: { x: number; y: number };
  nodeType: 'tab' | 'folder';
  nodeState: 'bound' | 'unbound';
  node: TabTreeNode | Folder;
}

/**
 * Chrome Storage存储结构
 */
export interface FolderStorageSchema {
  'folder-hierarchy': {
    folders: SerializedFolder[];
    nodeBindings: Record<string, string>;
    metadata: {
      version: string;
      lastSaved: number;
      folderCount: number;
    };
  };
}

/**
 * 序列化的文件夹格式（压缩存储）
 */
export interface SerializedFolder {
  i: string;           // id
  n: string;           // name
  p?: string;          // parentId
  c: string[];         // children ids
  b: string[];         // bound node ids
  ct: number;          // createdAt
  ut: number;          // updatedAt
}
