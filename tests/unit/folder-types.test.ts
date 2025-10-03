/**
 * 文件夹类型定义测试
 * 测试文件夹相关的TypeScript类型定义
 */

import { describe, it, expect } from 'vitest';
import type { 
  Folder, 
  NodeBinding, 
  FolderHierarchy, 
  ContextMenuProps,
  FolderStorageSchema,
  SerializedFolder
} from '@/types/folders';
import { 
  NodeBindingState,
  ContextMenuAction
} from '@/types/folders';

describe('文件夹类型定义', () => {
  describe('Folder接口', () => {
    it('应该包含所有必需的字段', () => {
      const folder: Folder = {
        id: 'folder-1',
        name: '测试文件夹',
        parentId: undefined,
        children: [],
        boundNodes: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      expect(folder.id).toBe('folder-1');
      expect(folder.name).toBe('测试文件夹');
      expect(folder.parentId).toBeUndefined();
      expect(folder.children).toEqual([]);
      expect(folder.boundNodes).toEqual([]);
      expect(typeof folder.createdAt).toBe('number');
      expect(typeof folder.updatedAt).toBe('number');
    });

    it('应该支持嵌套文件夹结构', () => {
      const parentFolder: Folder = {
        id: 'parent-folder',
        name: '父文件夹',
        parentId: undefined,
        children: [],
        boundNodes: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      const childFolder: Folder = {
        id: 'child-folder',
        name: '子文件夹',
        parentId: 'parent-folder',
        children: [],
        boundNodes: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      parentFolder.children.push(childFolder);
      
      expect(parentFolder.children).toHaveLength(1);
      expect(childFolder.parentId).toBe('parent-folder');
    });
  });

  describe('NodeBinding接口', () => {
    it('应该包含节点绑定信息', () => {
      const binding: NodeBinding = {
        nodeId: 'node-1',
        folderId: 'folder-1',
        boundAt: Date.now()
      };

      expect(binding.nodeId).toBe('node-1');
      expect(binding.folderId).toBe('folder-1');
      expect(typeof binding.boundAt).toBe('number');
    });
  });

  describe('FolderHierarchy接口', () => {
    it('应该管理文件夹层级结构', () => {
      const hierarchy: FolderHierarchy = {
        rootFolders: [],
        nodeBindings: new Map()
      };

      expect(hierarchy.rootFolders).toEqual([]);
      expect(hierarchy.nodeBindings).toBeInstanceOf(Map);
    });
  });

  describe('NodeBindingState枚举', () => {
    it('应该定义节点绑定状态', () => {
      expect(NodeBindingState.BOUND).toBe('bound');
      expect(NodeBindingState.UNBOUND).toBe('unbound');
    });
  });

  describe('ContextMenuAction枚举', () => {
    it('应该定义所有右键菜单操作', () => {
      expect(ContextMenuAction.COPY).toBe('copy');
      expect(ContextMenuAction.COPY_LINK).toBe('copy-link');
      expect(ContextMenuAction.PIN_TO).toBe('pin-to');
      expect(ContextMenuAction.OPEN_NEW_TAB).toBe('open-new-tab');
      expect(ContextMenuAction.MOVE_TO).toBe('move-to');
      expect(ContextMenuAction.RENAME).toBe('rename');
      expect(ContextMenuAction.DELETE).toBe('delete');
    });
  });

  describe('ContextMenuProps接口', () => {
    it('应该包含右键菜单属性', () => {
      const props: ContextMenuProps = {
        visible: true,
        position: { x: 100, y: 200 },
        nodeType: 'tab',
        nodeState: 'bound',
        node: {} as any
      };

      expect(props.visible).toBe(true);
      expect(props.position).toEqual({ x: 100, y: 200 });
      expect(props.nodeType).toBe('tab');
      expect(props.nodeState).toBe('bound');
    });
  });

  describe('FolderStorageSchema接口', () => {
    it('应该定义Chrome Storage存储结构', () => {
      const schema: FolderStorageSchema = {
        'folder-hierarchy': {
          folders: [],
          nodeBindings: {},
          metadata: {
            version: '1.0.0',
            lastSaved: Date.now(),
            folderCount: 0
          }
        }
      };

      expect(schema['folder-hierarchy']).toBeDefined();
      expect(schema['folder-hierarchy'].folders).toEqual([]);
      expect(schema['folder-hierarchy'].nodeBindings).toEqual({});
      expect(schema['folder-hierarchy'].metadata.version).toBe('1.0.0');
    });
  });

  describe('SerializedFolder接口', () => {
    it('应该定义序列化的文件夹格式', () => {
      const serialized: SerializedFolder = {
        i: 'folder-1',
        n: '测试文件夹',
        p: undefined,
        c: [],
        b: [],
        ct: Date.now(),
        ut: Date.now()
      };

      expect(serialized.i).toBe('folder-1');
      expect(serialized.n).toBe('测试文件夹');
      expect(serialized.p).toBeUndefined();
      expect(serialized.c).toEqual([]);
      expect(serialized.b).toEqual([]);
    });
  });
});