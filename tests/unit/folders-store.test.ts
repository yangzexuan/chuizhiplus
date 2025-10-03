/**
 * FoldersStore测试
 * 测试文件夹状态管理的Pinia Store
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useFoldersStore } from '@/stores/folders';
import type { Folder, NodeBinding } from '@/types/folders';
import { NodeBindingState } from '@/types/folders';

// Mock Chrome Storage API
const mockChromeStorage = {
    local: {
        get: vi.fn(),
        set: vi.fn(),
        remove: vi.fn(),
        clear: vi.fn()
    }
};

// @ts-ignore
global.chrome = {
    storage: mockChromeStorage
};

describe('FoldersStore', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        vi.clearAllMocks();
    });

    describe('文件夹CRUD操作', () => {
        it('应该能够创建新文件夹', async () => {
            const store = useFoldersStore();

            const folder = await store.createFolder('测试文件夹');

            expect(folder.name).toBe('测试文件夹');
            expect(folder.id).toBeDefined();
            expect(folder.parentId).toBeUndefined();
            expect(folder.children).toEqual([]);
            expect(folder.boundNodes).toEqual([]);
        });

        it('应该能够创建子文件夹', async () => {
            const store = useFoldersStore();

            const parentFolder = await store.createFolder('父文件夹');
            const childFolder = await store.createFolder('子文件夹', parentFolder.id);

            expect(childFolder.parentId).toBe(parentFolder.id);
            expect(parentFolder.children).toContain(childFolder);
        });

        it('应该能够重命名文件夹', async () => {
            const store = useFoldersStore();
            const folder = await store.createFolder('原始名称');

            await store.renameFolder(folder.id, '新名称');

            const updatedFolder = store.getFolderById(folder.id);
            expect(updatedFolder?.name).toBe('新名称');
        });

        it('应该能够移动文件夹', async () => {
            const store = useFoldersStore();
            const parent1 = await store.createFolder('父文件夹1');
            const parent2 = await store.createFolder('父文件夹2');
            const child = await store.createFolder('子文件夹', parent1.id);

            await store.moveFolder(child.id, parent2.id);

            const updatedChild = store.getFolderById(child.id);
            expect(updatedChild?.parentId).toBe(parent2.id);
            expect(parent1.children).not.toContain(child);
            expect(parent2.children).toContain(child);
        });

        it('应该能够删除文件夹', async () => {
            const store = useFoldersStore();
            const folder = await store.createFolder('要删除的文件夹');

            await store.deleteFolder(folder.id);

            const deletedFolder = store.getFolderById(folder.id);
            expect(deletedFolder).toBeNull();
        });

        it('删除文件夹时应该级联删除子文件夹', async () => {
            const store = useFoldersStore();
            const parent = await store.createFolder('父文件夹');
            const child = await store.createFolder('子文件夹', parent.id);

            await store.deleteFolder(parent.id);

            expect(store.getFolderById(parent.id)).toBeNull();
            expect(store.getFolderById(child.id)).toBeNull();
        });
    });

    describe('节点绑定操作', () => {
        it('应该能够绑定节点到文件夹', async () => {
            const store = useFoldersStore();
            const folder = await store.createFolder('测试文件夹');
            const nodeId = 'test-node-1';

            await store.bindNodeToFolder(nodeId, folder.id);

            const boundNodes = store.getNodesInFolder(folder.id);
            expect(boundNodes).toHaveLength(1);
            expect(boundNodes[0].id).toBe(nodeId);
        });

        it('应该能够解绑节点', async () => {
            const store = useFoldersStore();
            const folder = await store.createFolder('测试文件夹');
            const nodeId = 'test-node-1';

            await store.bindNodeToFolder(nodeId, folder.id);
            await store.unbindNodeFromFolder(nodeId);

            const boundNodes = store.getNodesInFolder(folder.id);
            expect(boundNodes).toHaveLength(0);
        });

        it('应该能够在文件夹间移动节点', async () => {
            const store = useFoldersStore();
            const folder1 = await store.createFolder('文件夹1');
            const folder2 = await store.createFolder('文件夹2');
            const nodeId = 'test-node-1';

            await store.bindNodeToFolder(nodeId, folder1.id);
            await store.moveNodeBetweenFolders(nodeId, folder2.id);

            const nodesInFolder1 = store.getNodesInFolder(folder1.id);
            const nodesInFolder2 = store.getNodesInFolder(folder2.id);

            expect(nodesInFolder1).toHaveLength(0);
            expect(nodesInFolder2).toHaveLength(1);
            expect(nodesInFolder2[0].id).toBe(nodeId);
        });
    });

    describe('文件夹层级关系管理', () => {
        it('应该能够获取根文件夹列表', async () => {
            const store = useFoldersStore();
            const rootFolder1 = await store.createFolder('根文件夹1');
            const rootFolder2 = await store.createFolder('根文件夹2');
            const childFolder = await store.createFolder('子文件夹', rootFolder1.id);

            const rootFolders = store.getRootFolders;

            expect(rootFolders).toHaveLength(2);
            expect(rootFolders.some(f => f.id === rootFolder1.id)).toBe(true);
            expect(rootFolders.some(f => f.id === rootFolder2.id)).toBe(true);
            expect(rootFolders.some(f => f.id === childFolder.id)).toBe(false);
        });

        it('应该能够获取文件夹的完整层级结构', async () => {
            const store = useFoldersStore();
            const parent = await store.createFolder('父文件夹');
            const child1 = await store.createFolder('子文件夹1', parent.id);
            const child2 = await store.createFolder('子文件夹2', parent.id);
            const grandchild = await store.createFolder('孙文件夹', child1.id);

            const hierarchy = store.getFolderHierarchy;

            expect(hierarchy.rootFolders.some(f => f.id === parent.id)).toBe(true);
            expect(parent.children.some(c => c.id === child1.id)).toBe(true);
            expect(parent.children.some(c => c.id === child2.id)).toBe(true);
            expect(child1.children.some(c => c.id === grandchild.id)).toBe(true);
        });

        it('应该防止循环依赖', async () => {
            const store = useFoldersStore();
            const parent = await store.createFolder('父文件夹');
            const child = await store.createFolder('子文件夹', parent.id);

            // 尝试将父文件夹移动到子文件夹下，应该失败
            await expect(store.moveFolder(parent.id, child.id)).rejects.toThrow('循环依赖');
        });
    });

    describe('数据持久化', () => {
        it('应该能够保存文件夹数据到Chrome Storage', async () => {
            const store = useFoldersStore();
            const folder = await store.createFolder('测试文件夹');

            await store.saveFolders();

            expect(mockChromeStorage.local.set).toHaveBeenCalledWith(
                expect.objectContaining({
                    'folder-hierarchy': expect.objectContaining({
                        folders: expect.any(Array),
                        nodeBindings: expect.any(Object),
                        metadata: expect.any(Object)
                    })
                })
            );
        });

        it('应该能够从Chrome Storage加载文件夹数据', async () => {
            const mockData = {
                'folder-hierarchy': {
                    folders: [{
                        i: 'test-folder-1',
                        n: '测试文件夹',
                        p: undefined,
                        c: [],
                        b: [],
                        ct: Date.now(),
                        ut: Date.now()
                    }],
                    nodeBindings: {},
                    metadata: {
                        version: '1.0.0',
                        lastSaved: Date.now(),
                        folderCount: 1
                    }
                }
            };

            mockChromeStorage.local.get.mockResolvedValue(mockData);

            const store = useFoldersStore();
            await store.loadFolders();

            const folders = store.getFolders;
            expect(folders).toHaveLength(1);
            expect(folders[0].name).toBe('测试文件夹');
        });
    });

    describe('错误处理', () => {
        it('应该处理文件夹名称重复的错误', async () => {
            const store = useFoldersStore();
            await store.createFolder('重复名称');

            await expect(store.createFolder('重复名称')).rejects.toThrow('文件夹名称已存在');
        });

        it('应该处理无效文件夹ID的错误', async () => {
            const store = useFoldersStore();

            await expect(store.renameFolder('invalid-id', '新名称')).rejects.toThrow('文件夹不存在');
        });

        it('应该处理存储失败的错误', async () => {
            const store = useFoldersStore();
            mockChromeStorage.local.set.mockRejectedValue(new Error('存储失败'));

            await store.createFolder('测试文件夹');

            await expect(store.saveFolders()).rejects.toThrow('存储失败');
        });
    });
});
