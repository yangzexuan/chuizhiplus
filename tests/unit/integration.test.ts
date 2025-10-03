/**
 * 集成测试
 * 测试文件夹与标签页的交互、UI组件的集成、状态同步等
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { mount } from '@vue/test-utils';
import { createPinia as createTestPinia } from 'pinia';
import App from '@/sidepanel/App.vue';
import { useFoldersStore } from '@/stores/folders';
import { useTabsStore } from '@/stores/tabs';
import type { Folder, TabTreeNode } from '@/types/folders';

// Mock Chrome APIs
const mockChromeStorage = {
    local: {
        get: vi.fn().mockResolvedValue({}),
        set: vi.fn().mockResolvedValue(undefined),
        remove: vi.fn().mockResolvedValue(undefined),
        clear: vi.fn().mockResolvedValue(undefined)
    }
};

const mockChromeTabs = {
    query: vi.fn().mockResolvedValue([
        { id: 1, title: '测试标签页1', url: 'https://example1.com', windowId: 1 },
        { id: 2, title: '测试标签页2', url: 'https://example2.com', windowId: 1 }
    ]),
    create: vi.fn().mockResolvedValue({ id: 3, title: '新标签页', url: 'chrome://newtab/', windowId: 1 }),
    update: vi.fn().mockResolvedValue({}),
    remove: vi.fn().mockResolvedValue(undefined)
};

const mockChromeWindows = {
    getAll: vi.fn().mockResolvedValue([
        { id: 1, type: 'normal', state: 'normal' }
    ])
};

// @ts-ignore
global.chrome = {
    storage: mockChromeStorage,
    tabs: mockChromeTabs,
    windows: mockChromeWindows
};

// Mock DragEvent
global.DragEvent = class DragEvent extends Event {
    constructor(type: string, eventInitDict?: DragEventInit) {
        super(type, eventInitDict);
    }
} as any;

describe('集成测试', () => {
    beforeEach(() => {
        setActivePinia(createTestPinia());
        vi.clearAllMocks();
    });

    describe('文件夹与标签页的交互', () => {
        it('应该能够将标签页绑定到文件夹', async () => {
            const foldersStore = useFoldersStore();
            const tabsStore = useTabsStore();
            
            // 创建文件夹
            const folder = await foldersStore.createFolder('测试文件夹');
            
            // 创建模拟标签页节点
            const mockNode: TabTreeNode = {
                id: 'tab-1',
                title: '测试标签页',
                url: 'https://example.com',
                favicon: 'https://example.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 1,
                parentId: undefined,
                children: [],
                level: 0,
                isExpanded: true,
                isVisible: true,
                folderId: undefined,
                bindingState: 'unbound' as any
            };
            
            // 绑定标签页到文件夹
            await foldersStore.bindNodeToFolder(mockNode.id, folder.id);
            
            // 验证绑定结果
            const boundNodes = foldersStore.getNodesInFolder(folder.id);
            expect(boundNodes).toHaveLength(1);
            expect(boundNodes[0].id).toBe(mockNode.id);
        });

        it('应该能够处理标签页在不同文件夹间的移动', async () => {
            const foldersStore = useFoldersStore();
            
            // 创建两个文件夹
            const folder1 = await foldersStore.createFolder('文件夹1');
            const folder2 = await foldersStore.createFolder('文件夹2');
            
            // 创建模拟标签页节点
            const mockNode: TabTreeNode = {
                id: 'tab-1',
                title: '测试标签页',
                url: 'https://example.com',
                favicon: 'https://example.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 1,
                parentId: undefined,
                children: [],
                level: 0,
                isExpanded: true,
                isVisible: true,
                folderId: folder1.id,
                bindingState: 'bound' as any
            };
            
            // 先绑定到文件夹1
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

        it('应该能够处理标签页的解绑', async () => {
            const foldersStore = useFoldersStore();
            
            // 创建文件夹和标签页
            const folder = await foldersStore.createFolder('测试文件夹');
            const mockNode: TabTreeNode = {
                id: 'tab-1',
                title: '测试标签页',
                url: 'https://example.com',
                favicon: 'https://example.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 1,
                parentId: undefined,
                children: [],
                level: 0,
                isExpanded: true,
                isVisible: true,
                folderId: folder.id,
                bindingState: 'bound' as any
            };
            
            // 绑定标签页
            await foldersStore.bindNodeToFolder(mockNode.id, folder.id);
            
            // 解绑标签页
            await foldersStore.unbindNodeFromFolder(mockNode.id);
            
            // 验证解绑结果
            const boundNodes = foldersStore.getNodesInFolder(folder.id);
            expect(boundNodes).toHaveLength(0);
        });
    });

    describe('UI组件的集成', () => {
        it('应该能够正确渲染App组件', async () => {
            const wrapper = mount(App, {
                global: {
                    plugins: [createTestPinia()]
                }
            });
            
            // 验证主要组件存在
            expect(wrapper.find('.app').exists()).toBe(true);
            expect(wrapper.find('.header').exists()).toBe(true);
            expect(wrapper.find('.search-bar').exists()).toBe(true);
            expect(wrapper.find('.folder-section').exists()).toBe(true);
            expect(wrapper.find('.main').exists()).toBe(true);
            expect(wrapper.find('.footer').exists()).toBe(true);
        });

        it('应该能够处理文件夹选择事件', async () => {
            const wrapper = mount(App, {
                global: {
                    plugins: [createTestPinia()]
                }
            });
            
            // 模拟文件夹选择
            const foldersStore = useFoldersStore();
            const folder = await foldersStore.createFolder('测试文件夹');
            
            // 触发文件夹选择事件
            await wrapper.vm.handleFolderSelected(folder);
            
            // 验证事件处理
            expect(wrapper.vm.contextMenu.visible).toBe(false);
        });

        it('应该能够处理右键菜单事件', async () => {
            const wrapper = mount(App, {
                global: {
                    plugins: [createTestPinia()]
                }
            });
            
            // 模拟右键菜单事件
            const foldersStore = useFoldersStore();
            const folder = await foldersStore.createFolder('测试文件夹');
            const mockEvent = new MouseEvent('contextmenu', { clientX: 100, clientY: 100 });
            
            // 触发右键菜单事件
            await wrapper.vm.handleFolderContextMenu(folder, mockEvent);
            
            // 验证右键菜单状态
            expect(wrapper.vm.contextMenu.visible).toBe(true);
            expect(wrapper.vm.contextMenu.nodeType).toBe('folder');
            expect(wrapper.vm.contextMenu.node).toBe(folder);
        });

        it('应该能够处理操作按钮事件', async () => {
            const wrapper = mount(App, {
                global: {
                    plugins: [createTestPinia()]
                }
            });
            
            // 模拟创建文件夹事件
            const foldersStore = useFoldersStore();
            const createFolderSpy = vi.spyOn(foldersStore, 'createFolder').mockResolvedValue({
                id: 'test-folder',
                name: '测试文件夹',
                parentId: undefined,
                children: [],
                boundNodes: [],
                createdAt: Date.now(),
                updatedAt: Date.now()
            });
            
            // 触发创建文件夹事件
            await wrapper.vm.handleCreateFolder();
            
            // 验证事件处理
            expect(createFolderSpy).toHaveBeenCalled();
        });
    });

    describe('状态同步', () => {
        it('应该能够同步文件夹状态变化', async () => {
            const foldersStore = useFoldersStore();
            
            // 创建文件夹
            const folder = await foldersStore.createFolder('测试文件夹');
            
            // 修改文件夹名称
            await foldersStore.renameFolder(folder.id, '新名称');
            
            // 验证状态同步
            const updatedFolder = foldersStore.getFolderById(folder.id);
            expect(updatedFolder?.name).toBe('新名称');
            expect(updatedFolder?.updatedAt).toBeGreaterThan(folder.updatedAt);
        });

        it('应该能够同步节点绑定状态', async () => {
            const foldersStore = useFoldersStore();
            
            // 创建文件夹和节点
            const folder = await foldersStore.createFolder('测试文件夹');
            const mockNode: TabTreeNode = {
                id: 'tab-1',
                title: '测试标签页',
                url: 'https://example.com',
                favicon: 'https://example.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 1,
                parentId: undefined,
                children: [],
                level: 0,
                isExpanded: true,
                isVisible: true,
                folderId: undefined,
                bindingState: 'unbound' as any
            };
            
            // 绑定节点
            await foldersStore.bindNodeToFolder(mockNode.id, folder.id);
            
            // 验证状态同步
            const nodeBinding = foldersStore.nodeBindings.get(mockNode.id);
            expect(nodeBinding).toBe(folder.id);
            
            const boundNodes = foldersStore.getNodesInFolder(folder.id);
            expect(boundNodes).toHaveLength(1);
        });

        it('应该能够同步数据持久化', async () => {
            const foldersStore = useFoldersStore();
            
            // 创建文件夹
            const folder = await foldersStore.createFolder('测试文件夹');
            
            // 保存数据
            await foldersStore.saveFolders();
            
            // 验证Chrome Storage被调用
            expect(mockChromeStorage.local.set).toHaveBeenCalled();
            
            // 验证保存的数据结构
            const savedData = mockChromeStorage.local.set.mock.calls[0][0];
            expect(savedData['folder-hierarchy']).toBeDefined();
            expect(savedData['folder-hierarchy'].folders).toHaveLength(1);
        });
    });

    describe('Chrome API集成', () => {
        it('应该能够与Chrome Tabs API集成', async () => {
            const foldersStore = useFoldersStore();
            
            // 模拟Chrome Tabs API调用
            const tabs = await chrome.tabs.query({});
            expect(tabs).toHaveLength(2);
            expect(tabs[0].title).toBe('测试标签页1');
        });

        it('应该能够与Chrome Storage API集成', async () => {
            const foldersStore = useFoldersStore();
            
            // 创建文件夹
            const folder = await foldersStore.createFolder('测试文件夹');
            
            // 保存数据
            await foldersStore.saveFolders();
            
            // 验证Chrome Storage API被调用
            expect(mockChromeStorage.local.set).toHaveBeenCalled();
        });

        it('应该能够处理Chrome API错误', async () => {
            const foldersStore = useFoldersStore();
            
            // 模拟Chrome API错误
            mockChromeStorage.local.set.mockRejectedValue(new Error('Storage error'));
            
            // 尝试保存数据
            try {
                await foldersStore.saveFolders();
                expect.fail('应该抛出错误');
            } catch (error) {
                expect(error.message).toContain('保存文件夹数据失败');
            }
        });
    });

    describe('完整用户流程', () => {
        it('应该能够完成完整的文件夹管理流程', async () => {
            const foldersStore = useFoldersStore();
            
            // 1. 创建文件夹
            const parentFolder = await foldersStore.createFolder('父文件夹');
            const childFolder = await foldersStore.createFolder('子文件夹', parentFolder.id);
            
            // 2. 创建标签页节点
            const mockNode: TabTreeNode = {
                id: 'tab-1',
                title: '测试标签页',
                url: 'https://example.com',
                favicon: 'https://example.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 1,
                parentId: undefined,
                children: [],
                level: 0,
                isExpanded: true,
                isVisible: true,
                folderId: undefined,
                bindingState: 'unbound' as any
            };
            
            // 3. 绑定标签页到子文件夹
            await foldersStore.bindNodeToFolder(mockNode.id, childFolder.id);
            
            // 4. 移动标签页到父文件夹
            await foldersStore.moveNodeBetweenFolders(mockNode.id, parentFolder.id);
            
            // 5. 重命名父文件夹
            await foldersStore.renameFolder(parentFolder.id, '新父文件夹');
            
            // 6. 保存数据
            await foldersStore.saveFolders();
            
            // 验证最终状态
            const finalParentFolder = foldersStore.getFolderById(parentFolder.id);
            const finalChildFolder = foldersStore.getFolderById(childFolder.id);
            const nodesInParent = foldersStore.getNodesInFolder(parentFolder.id);
            
            expect(finalParentFolder?.name).toBe('新父文件夹');
            expect(finalChildFolder?.parentId).toBe(parentFolder.id);
            expect(nodesInParent).toHaveLength(1);
            expect(nodesInParent[0].id).toBe(mockNode.id);
        });

        it('应该能够处理复杂的嵌套结构', async () => {
            const foldersStore = useFoldersStore();
            
            // 创建深层嵌套结构
            let parentId: string | undefined;
            const folders: Folder[] = [];
            
            for (let i = 0; i < 5; i++) {
                const folder = await foldersStore.createFolder(`层级${i}`, parentId);
                folders.push(folder);
                parentId = folder.id;
            }
            
            // 验证层级结构
            const rootFolders = foldersStore.getRootFolders;
            expect(rootFolders).toHaveLength(1);
            expect(rootFolders[0].name).toBe('层级0');
            
            // 验证层级深度
            const deepestFolder = folders[folders.length - 1];
            const depth = foldersStore.getFolderDepth(deepestFolder.id);
            expect(depth).toBe(4);
            
            // 验证路径
            const path = foldersStore.getFolderPath(deepestFolder.id);
            expect(path).toHaveLength(5);
            expect(path[0].name).toBe('层级0');
            expect(path[4].name).toBe('层级4');
        });

        it('应该能够处理批量操作', async () => {
            const foldersStore = useFoldersStore();
            
            // 创建多个文件夹
            const folders = [];
            for (let i = 0; i < 10; i++) {
                const folder = await foldersStore.createFolder(`文件夹${i}`);
                folders.push(folder);
            }
            
            // 批量重命名
            const renameList = folders.map(folder => ({
                id: folder.id,
                name: `新${folder.name}`
            }));
            
            const result = await foldersStore.batchRenameFolders(renameList);
            expect(result.success).toBe(true);
            
            // 验证重命名结果
            const updatedFolders = foldersStore.getFolders;
            expect(updatedFolders.every(f => f.name.startsWith('新'))).toBe(true);
            
            // 批量删除
            const deleteIds = folders.slice(0, 5).map(f => f.id);
            const deleteResult = await foldersStore.batchDeleteFolders(deleteIds);
            expect(deleteResult.success).toBe(true);
            
            // 验证删除结果
            const remainingFolders = foldersStore.getFolders;
            expect(remainingFolders).toHaveLength(5);
        });
    });
});