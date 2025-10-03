/**
 * 文件夹层级管理测试
 * 测试文件夹嵌套结构、循环依赖检测等功能
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useFoldersStore } from '@/stores/folders';
import type { Folder } from '@/types/folders';

// Mock Chrome Storage API
const mockChromeStorage = {
    local: {
        get: vi.fn().mockResolvedValue({}),
        set: vi.fn().mockResolvedValue(undefined),
        remove: vi.fn().mockResolvedValue(undefined),
        clear: vi.fn().mockResolvedValue(undefined)
    }
};

// @ts-ignore
global.chrome = {
    storage: mockChromeStorage
};

describe('文件夹层级管理', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        vi.clearAllMocks();
    });

    describe('嵌套结构管理', () => {
        it('应该能够创建嵌套文件夹', async () => {
            const store = useFoldersStore();
            
            // 创建父文件夹
            const parentFolder = await store.createFolder('父文件夹');
            expect(parentFolder.parentId).toBeUndefined();
            
            // 创建子文件夹
            const childFolder = await store.createFolder('子文件夹', parentFolder.id);
            expect(childFolder.parentId).toBe(parentFolder.id);
            
            // 验证层级关系
            const folders = store.getFolders;
            const parent = folders.find(f => f.id === parentFolder.id);
            const child = folders.find(f => f.id === childFolder.id);
            
            expect(parent?.children).toContain(child);
            expect(child?.parentId).toBe(parent?.id);
        });

        it('应该能够创建多层嵌套文件夹', async () => {
            const store = useFoldersStore();
            
            // 创建三层嵌套结构
            const level1 = await store.createFolder('第一层');
            const level2 = await store.createFolder('第二层', level1.id);
            const level3 = await store.createFolder('第三层', level2.id);
            
            // 验证层级关系
            const folders = store.getFolders;
            const l1 = folders.find(f => f.id === level1.id);
            const l2 = folders.find(f => f.id === level2.id);
            const l3 = folders.find(f => f.id === level3.id);
            
            expect(l1?.children).toContain(l2);
            expect(l2?.children).toContain(l3);
            expect(l2?.parentId).toBe(l1?.id);
            expect(l3?.parentId).toBe(l2?.id);
        });

        it('应该能够获取文件夹的完整路径', async () => {
            const store = useFoldersStore();
            
            // 创建嵌套结构
            const parent = await store.createFolder('父文件夹');
            const child = await store.createFolder('子文件夹', parent.id);
            const grandchild = await store.createFolder('孙文件夹', child.id);
            
            // 验证路径
            const parentPath = store.getFolderPath(parent.id);
            const childPath = store.getFolderPath(child.id);
            const grandchildPath = store.getFolderPath(grandchild.id);
            
            expect(parentPath).toEqual([parent]);
            expect(childPath).toEqual([parent, child]);
            expect(grandchildPath).toEqual([parent, child, grandchild]);
        });
    });

    describe('循环依赖检测', () => {
        it('应该能够检测直接循环依赖', async () => {
            const store = useFoldersStore();
            
            const folder1 = await store.createFolder('文件夹1');
            const folder2 = await store.createFolder('文件夹2', folder1.id);
            
            // 尝试将文件夹1移动到文件夹2下（应该失败）
            try {
                await store.moveFolder(folder1.id, folder2.id);
                expect.fail('应该抛出循环依赖错误');
            } catch (error) {
                expect(error.message).toContain('循环依赖');
            }
        });

        it('应该能够检测间接循环依赖', async () => {
            const store = useFoldersStore();
            
            // 创建 A -> B -> C 的层级结构
            const folderA = await store.createFolder('文件夹A');
            const folderB = await store.createFolder('文件夹B', folderA.id);
            const folderC = await store.createFolder('文件夹C', folderB.id);
            
            // 尝试将文件夹A移动到文件夹C下（应该失败）
            try {
                await store.moveFolder(folderA.id, folderC.id);
                expect.fail('应该抛出循环依赖错误');
            } catch (error) {
                expect(error.message).toContain('循环依赖');
            }
        });

        it('应该允许移动到非子文件夹', async () => {
            const store = useFoldersStore();
            
            const folder1 = await store.createFolder('文件夹1');
            const folder2 = await store.createFolder('文件夹2');
            const folder3 = await store.createFolder('文件夹3', folder2.id);
            
            // 将文件夹1移动到文件夹3下（应该成功）
            await store.moveFolder(folder1.id, folder3.id);
            
            // 验证移动结果
            const folders = store.getFolders;
            const movedFolder = folders.find(f => f.id === folder1.id);
            expect(movedFolder?.parentId).toBe(folder3.id);
        });
    });

    describe('层级显示', () => {
        it('应该能够获取根文件夹列表', async () => {
            const store = useFoldersStore();
            
            const root1 = await store.createFolder('根文件夹1');
            const root2 = await store.createFolder('根文件夹2');
            const child = await store.createFolder('子文件夹', root1.id);
            
            const rootFolders = store.getRootFolders;
            expect(rootFolders).toHaveLength(2);
            expect(rootFolders.some(f => f.id === root1.id)).toBe(true);
            expect(rootFolders.some(f => f.id === root2.id)).toBe(true);
            expect(rootFolders.some(f => f.id === child.id)).toBe(false);
        });

        it('应该能够获取文件夹的层级深度', async () => {
            const store = useFoldersStore();
            
            const level1 = await store.createFolder('第一层');
            const level2 = await store.createFolder('第二层', level1.id);
            const level3 = await store.createFolder('第三层', level2.id);
            
            expect(store.getFolderDepth(level1.id)).toBe(0);
            expect(store.getFolderDepth(level2.id)).toBe(1);
            expect(store.getFolderDepth(level3.id)).toBe(2);
        });

        it('应该能够获取文件夹的所有子文件夹', async () => {
            const store = useFoldersStore();
            
            const parent = await store.createFolder('父文件夹');
            const child1 = await store.createFolder('子文件夹1', parent.id);
            const child2 = await store.createFolder('子文件夹2', parent.id);
            const grandchild = await store.createFolder('孙文件夹', child1.id);
            
            const allChildren = store.getAllChildFolders(parent.id);
            expect(allChildren).toHaveLength(3);
            expect(allChildren.some(f => f.id === child1.id)).toBe(true);
            expect(allChildren.some(f => f.id === child2.id)).toBe(true);
            expect(allChildren.some(f => f.id === grandchild.id)).toBe(true);
        });
    });

    describe('批量操作', () => {
        it('应该能够批量移动文件夹', async () => {
            const store = useFoldersStore();
            
            const parent1 = await store.createFolder('父文件夹1');
            const parent2 = await store.createFolder('父文件夹2');
            const child1 = await store.createFolder('子文件夹1', parent1.id);
            const child2 = await store.createFolder('子文件夹2', parent1.id);
            
            // 批量移动子文件夹到父文件夹2
            const result = await store.batchMoveFolders([child1.id, child2.id], parent2.id);
            expect(result.success).toBe(true);
            
            // 验证移动结果
            const folders = store.getFolders;
            const movedChild1 = folders.find(f => f.id === child1.id);
            const movedChild2 = folders.find(f => f.id === child2.id);
            
            expect(movedChild1?.parentId).toBe(parent2.id);
            expect(movedChild2?.parentId).toBe(parent2.id);
        });

        it('应该能够批量删除文件夹', async () => {
            const store = useFoldersStore();
            
            const parent = await store.createFolder('父文件夹');
            const child1 = await store.createFolder('子文件夹1', parent.id);
            const child2 = await store.createFolder('子文件夹2', parent.id);
            const grandchild = await store.createFolder('孙文件夹', child1.id);
            
            // 批量删除子文件夹
            const result = await store.batchDeleteFolders([child1.id, child2.id]);
            expect(result.success).toBe(true);
            
            // 验证删除结果
            const folders = store.getFolders;
            expect(folders.find(f => f.id === child1.id)).toBeUndefined();
            expect(folders.find(f => f.id === child2.id)).toBeUndefined();
            expect(folders.find(f => f.id === grandchild.id)).toBeUndefined(); // 级联删除
            expect(folders.find(f => f.id === parent.id)).toBeDefined();
        });

        it('应该能够批量重命名文件夹', async () => {
            const store = useFoldersStore();
            
            const folder1 = await store.createFolder('文件夹1');
            const folder2 = await store.createFolder('文件夹2');
            
            // 批量重命名
            const result = await store.batchRenameFolders([
                { id: folder1.id, name: '新文件夹1' },
                { id: folder2.id, name: '新文件夹2' }
            ]);
            expect(result.success).toBe(true);
            
            // 验证重命名结果
            const folders = store.getFolders;
            const renamed1 = folders.find(f => f.id === folder1.id);
            const renamed2 = folders.find(f => f.id === folder2.id);
            
            expect(renamed1?.name).toBe('新文件夹1');
            expect(renamed2?.name).toBe('新文件夹2');
        });
    });

    describe('性能优化', () => {
        it('应该能够处理大量文件夹的层级管理', async () => {
            const store = useFoldersStore();
            
            // 创建100个文件夹的嵌套结构
            const startTime = Date.now();
            
            let parentId: string | undefined;
            for (let i = 0; i < 100; i++) {
                const folder = await store.createFolder(`文件夹${i}`, parentId);
                parentId = folder.id;
            }
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // 性能要求：100个文件夹的创建应该在1秒内完成
            expect(duration).toBeLessThan(1000);
            
            // 验证层级结构
            const folders = store.getFolders;
            expect(folders).toHaveLength(100);
            
            // 验证根文件夹只有一个
            const rootFolders = store.getRootFolders;
            expect(rootFolders).toHaveLength(1);
        });

        it('应该能够快速检测循环依赖', async () => {
            const store = useFoldersStore();
            
            // 创建深层嵌套结构
            let parentId: string | undefined;
            for (let i = 0; i < 50; i++) {
                const folder = await store.createFolder(`文件夹${i}`, parentId);
                parentId = folder.id;
            }
            
            const startTime = Date.now();
            
            // 尝试创建循环依赖
            try {
                await store.moveFolder(store.getRootFolders[0].id, parentId!);
                expect.fail('应该抛出循环依赖错误');
            } catch (error) {
                expect(error.message).toContain('循环依赖');
            }
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // 性能要求：循环依赖检测应该在100ms内完成
            expect(duration).toBeLessThan(100);
        });
    });
});
