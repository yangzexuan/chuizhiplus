/**
 * 节点状态管理测试
 * 测试节点绑定状态切换、状态转换、视觉指示等功能
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useFoldersStore } from '@/stores/folders';
import { useTabsStore } from '@/stores/tabs';
import type { Folder, TabTreeNode } from '@/types/folders';
import { NodeBindingState } from '@/types/folders';

// Mock Chrome Storage API
const mockChromeStorage = {
    local: {
        get: vi.fn().mockResolvedValue({}),
        set: vi.fn().mockResolvedValue(undefined),
        remove: vi.fn().mockResolvedValue(undefined),
        clear: vi.fn().mockResolvedValue(undefined)
    }
};

// Mock Chrome Tabs API
const mockChromeTabs = {
    query: vi.fn().mockResolvedValue([]),
    create: vi.fn().mockResolvedValue({ id: 1, url: 'chrome://newtab/' }),
    update: vi.fn().mockResolvedValue({}),
    remove: vi.fn().mockResolvedValue(undefined)
};

// @ts-ignore
global.chrome = {
    storage: mockChromeStorage,
    tabs: mockChromeTabs
};

describe('节点状态管理', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        vi.clearAllMocks();
    });

    describe('节点绑定状态切换', () => {
        it('应该能够将游离态节点绑定到文件夹', async () => {
            const foldersStore = useFoldersStore();
            const tabsStore = useTabsStore();
            
            // 创建文件夹
            const folder = await foldersStore.createFolder('测试文件夹');
            
            // 创建模拟节点
            const mockNode: TabTreeNode = {
                id: 'node-1',
                title: '测试节点',
                url: 'https://example.com',
                favicon: 'https://example.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                isExpanded: true,
                isVisible: true,
                folderId: undefined,
                bindingState: NodeBindingState.UNBOUND
            };
            
            // 绑定节点到文件夹
            await foldersStore.bindNodeToFolder(mockNode.id, folder.id);
            
            // 验证绑定结果
            const boundNodes = foldersStore.getNodesInFolder(folder.id);
            expect(boundNodes).toHaveLength(1);
            expect(boundNodes[0].id).toBe(mockNode.id);
            
            // 验证节点状态
            const nodeBinding = foldersStore.nodeBindings.get(mockNode.id);
            expect(nodeBinding).toBe(folder.id);
        });

        it('应该能够将绑定态节点解绑为游离态', async () => {
            const foldersStore = useFoldersStore();
            
            // 创建文件夹和节点
            const folder = await foldersStore.createFolder('测试文件夹');
            const mockNode: TabTreeNode = {
                id: 'node-1',
                title: '测试节点',
                url: 'https://example.com',
                favicon: 'https://example.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                isExpanded: true,
                isVisible: true,
                folderId: folder.id,
                bindingState: NodeBindingState.BOUND
            };
            
            // 先绑定节点
            await foldersStore.bindNodeToFolder(mockNode.id, folder.id);
            
            // 解绑节点
            await foldersStore.unbindNodeFromFolder(mockNode.id);
            
            // 验证解绑结果
            const boundNodes = foldersStore.getNodesInFolder(folder.id);
            expect(boundNodes).toHaveLength(0);
            
            // 验证节点状态
            const nodeBinding = foldersStore.nodeBindings.get(mockNode.id);
            expect(nodeBinding).toBeUndefined();
        });

        it('应该能够在不同文件夹间移动节点', async () => {
            const foldersStore = useFoldersStore();
            
            // 创建两个文件夹
            const folder1 = await foldersStore.createFolder('文件夹1');
            const folder2 = await foldersStore.createFolder('文件夹2');
            
            // 创建节点并绑定到文件夹1
            const mockNode: TabTreeNode = {
                id: 'node-1',
                title: '测试节点',
                url: 'https://example.com',
                favicon: 'https://example.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                isExpanded: true,
                isVisible: true,
                folderId: folder1.id,
                bindingState: NodeBindingState.BOUND
            };
            
            await foldersStore.bindNodeToFolder(mockNode.id, folder1.id);
            
            // 移动到文件夹2
            await foldersStore.moveNodeBetweenFolders(mockNode.id, folder2.id);
            
            // 验证移动结果
            const nodesInFolder1 = foldersStore.getNodesInFolder(folder1.id);
            const nodesInFolder2 = foldersStore.getNodesInFolder(folder2.id);
            
            expect(nodesInFolder1).toHaveLength(0);
            expect(nodesInFolder2).toHaveLength(1);
            expect(nodesInFolder2[0].id).toBe(mockNode.id);
        });
    });

    describe('节点状态转换', () => {
        it('应该能够处理节点从游离态到绑定态的转换', async () => {
            const foldersStore = useFoldersStore();
            
            const folder = await foldersStore.createFolder('测试文件夹');
            const mockNode: TabTreeNode = {
                id: 'node-1',
                title: '测试节点',
                url: 'https://example.com',
                favicon: 'https://example.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                isExpanded: true,
                isVisible: true,
                folderId: undefined,
                bindingState: NodeBindingState.UNBOUND
            };
            
            // 验证初始状态
            expect(mockNode.bindingState).toBe(NodeBindingState.UNBOUND);
            expect(mockNode.folderId).toBeUndefined();
            
            // 绑定节点
            await foldersStore.bindNodeToFolder(mockNode.id, folder.id);
            
            // 验证状态转换
            const boundNodes = foldersStore.getNodesInFolder(folder.id);
            const boundNode = boundNodes[0];
            expect(boundNode.bindingState).toBe(NodeBindingState.BOUND);
            expect(boundNode.folderId).toBe(folder.id);
        });

        it('应该能够处理节点从绑定态到游离态的转换', async () => {
            const foldersStore = useFoldersStore();
            
            const folder = await foldersStore.createFolder('测试文件夹');
            const mockNode: TabTreeNode = {
                id: 'node-1',
                title: '测试节点',
                url: 'https://example.com',
                favicon: 'https://example.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                isExpanded: true,
                isVisible: true,
                folderId: folder.id,
                bindingState: NodeBindingState.BOUND
            };
            
            // 先绑定节点
            await foldersStore.bindNodeToFolder(mockNode.id, folder.id);
            
            // 解绑节点
            await foldersStore.unbindNodeFromFolder(mockNode.id);
            
            // 验证状态转换
            const boundNodes = foldersStore.getNodesInFolder(folder.id);
            expect(boundNodes).toHaveLength(0);
        });

        it('应该能够处理节点在不同文件夹间的状态转换', async () => {
            const foldersStore = useFoldersStore();
            
            const folder1 = await foldersStore.createFolder('文件夹1');
            const folder2 = await foldersStore.createFolder('文件夹2');
            
            const mockNode: TabTreeNode = {
                id: 'node-1',
                title: '测试节点',
                url: 'https://example.com',
                favicon: 'https://example.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                isExpanded: true,
                isVisible: true,
                folderId: folder1.id,
                bindingState: NodeBindingState.BOUND
            };
            
            // 先绑定到文件夹1
            await foldersStore.bindNodeToFolder(mockNode.id, folder1.id);
            
            // 移动到文件夹2
            await foldersStore.moveNodeBetweenFolders(mockNode.id, folder2.id);
            
            // 验证状态转换
            const nodesInFolder1 = foldersStore.getNodesInFolder(folder1.id);
            const nodesInFolder2 = foldersStore.getNodesInFolder(folder2.id);
            
            expect(nodesInFolder1).toHaveLength(0);
            expect(nodesInFolder2).toHaveLength(1);
            expect(nodesInFolder2[0].folderId).toBe(folder2.id);
        });
    });

    describe('节点状态视觉指示', () => {
        it('应该能够获取节点的绑定状态', async () => {
            const foldersStore = useFoldersStore();
            
            const folder = await foldersStore.createFolder('测试文件夹');
            const mockNode: TabTreeNode = {
                id: 'node-1',
                title: '测试节点',
                url: 'https://example.com',
                favicon: 'https://example.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                isExpanded: true,
                isVisible: true,
                folderId: undefined,
                bindingState: NodeBindingState.UNBOUND
            };
            
            // 验证初始状态
            const initialState = foldersStore.getNodeBindingState(mockNode.id);
            expect(initialState).toBe(NodeBindingState.UNBOUND);
            
            // 绑定节点
            await foldersStore.bindNodeToFolder(mockNode.id, folder.id);
            
            // 验证绑定后状态
            const boundState = foldersStore.getNodeBindingState(mockNode.id);
            expect(boundState).toBe(NodeBindingState.BOUND);
        });

        it('应该能够获取节点所属的文件夹', async () => {
            const foldersStore = useFoldersStore();
            
            const folder = await foldersStore.createFolder('测试文件夹');
            const mockNode: TabTreeNode = {
                id: 'node-1',
                title: '测试节点',
                url: 'https://example.com',
                favicon: 'https://example.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                isExpanded: true,
                isVisible: true,
                folderId: undefined,
                bindingState: NodeBindingState.UNBOUND
            };
            
            // 验证初始状态
            const initialFolder = foldersStore.getNodeFolder(mockNode.id);
            expect(initialFolder).toBeUndefined();
            
            // 绑定节点
            await foldersStore.bindNodeToFolder(mockNode.id, folder.id);
            
            // 验证绑定后状态
            const boundFolder = foldersStore.getNodeFolder(mockNode.id);
            expect(boundFolder?.id).toBe(folder.id);
        });

        it('应该能够获取所有游离态节点', async () => {
            const foldersStore = useFoldersStore();
            
            const folder = await foldersStore.createFolder('测试文件夹');
            
            // 创建多个节点
            const unboundNode1: TabTreeNode = {
                id: 'node-1',
                title: '游离节点1',
                url: 'https://example1.com',
                favicon: 'https://example1.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                isExpanded: true,
                isVisible: true,
                folderId: undefined,
                bindingState: NodeBindingState.UNBOUND
            };
            
            const unboundNode2: TabTreeNode = {
                id: 'node-2',
                title: '游离节点2',
                url: 'https://example2.com',
                favicon: 'https://example2.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 2,
                parentId: undefined,
                children: [],
                depth: 0,
                isExpanded: true,
                isVisible: true,
                folderId: undefined,
                bindingState: NodeBindingState.UNBOUND
            };
            
            const boundNode: TabTreeNode = {
                id: 'node-3',
                title: '绑定节点',
                url: 'https://example3.com',
                favicon: 'https://example3.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 3,
                parentId: undefined,
                children: [],
                depth: 0,
                isExpanded: true,
                isVisible: true,
                folderId: folder.id,
                bindingState: NodeBindingState.BOUND
            };
            
            // 绑定一个节点
            await foldersStore.bindNodeToFolder(boundNode.id, folder.id);
            
            // 获取游离态节点
            const unboundNodes = foldersStore.getUnboundNodes();
            expect(unboundNodes).toHaveLength(2);
            expect(unboundNodes.some(n => n.id === unboundNode1.id)).toBe(true);
            expect(unboundNodes.some(n => n.id === unboundNode2.id)).toBe(true);
            expect(unboundNodes.some(n => n.id === boundNode.id)).toBe(false);
        });
    });

    describe('节点状态持久化', () => {
        it('应该能够持久化节点绑定状态', async () => {
            const foldersStore = useFoldersStore();
            
            const folder = await foldersStore.createFolder('测试文件夹');
            const mockNode: TabTreeNode = {
                id: 'node-1',
                title: '测试节点',
                url: 'https://example.com',
                favicon: 'https://example.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                isExpanded: true,
                isVisible: true,
                folderId: undefined,
                bindingState: NodeBindingState.UNBOUND
            };
            
            // 绑定节点
            await foldersStore.bindNodeToFolder(mockNode.id, folder.id);
            
            // 保存状态
            await foldersStore.saveFolders();
            
            // 验证Chrome Storage被调用
            expect(mockChromeStorage.local.set).toHaveBeenCalled();
            
            // 模拟重新加载
            const newFoldersStore = useFoldersStore();
            await newFoldersStore.loadFolders();
            
            // 验证状态被正确恢复
            const restoredNodes = newFoldersStore.getNodesInFolder(folder.id);
            expect(restoredNodes).toHaveLength(1);
            expect(restoredNodes[0].id).toBe(mockNode.id);
        });

        it('应该能够处理节点状态的数据迁移', async () => {
            const foldersStore = useFoldersStore();
            
            // 模拟旧版本数据
            const oldData = {
                'folder-hierarchy': {
                    folders: [],
                    nodeBindings: {
                        'node-1': 'folder-1',
                        'node-2': 'folder-2'
                    },
                    metadata: {
                        version: '0.9.0',
                        lastSaved: Date.now(),
                        folderCount: 0
                    }
                }
            };
            
            mockChromeStorage.local.get.mockResolvedValue(oldData);
            
            // 加载数据
            await foldersStore.loadFolders();
            
            // 验证数据迁移
            expect(foldersStore.nodeBindings.size).toBe(2);
            expect(foldersStore.nodeBindings.get('node-1')).toBe('folder-1');
            expect(foldersStore.nodeBindings.get('node-2')).toBe('folder-2');
        });
    });
});
