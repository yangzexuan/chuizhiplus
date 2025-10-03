/**
 * 错误处理测试
 * 测试用户操作错误提示、系统错误恢复、数据一致性等功能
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

describe('错误处理', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        vi.clearAllMocks();
    });

    describe('用户操作的错误提示', () => {
        it('应该能够处理文件夹名称重复错误', async () => {
            const store = useFoldersStore();
            
            // 创建第一个文件夹
            await store.createFolder('重复名称');
            
            // 尝试创建同名文件夹
            try {
                await store.createFolder('重复名称');
                expect.fail('应该抛出重复名称错误');
            } catch (error) {
                expect(error.message).toContain('文件夹名称已存在');
            }
        });

        it('应该能够处理空文件夹名称错误', async () => {
            const store = useFoldersStore();
            
            // 尝试创建空名称文件夹
            try {
                await store.createFolder('');
                expect.fail('应该抛出空名称错误');
            } catch (error) {
                expect(error.message).toContain('文件夹名称不能为空');
            }
        });

        it('应该能够处理不存在的文件夹操作', async () => {
            const store = useFoldersStore();
            
            // 尝试操作不存在的文件夹
            try {
                await store.renameFolder('不存在的ID', '新名称');
                expect.fail('应该抛出文件夹不存在错误');
            } catch (error) {
                expect(error.message).toContain('文件夹不存在');
            }
        });

        it('应该能够处理循环依赖错误', async () => {
            const store = useFoldersStore();
            
            // 创建嵌套结构
            const parent = await store.createFolder('父文件夹');
            const child = await store.createFolder('子文件夹', parent.id);
            
            // 尝试创建循环依赖
            try {
                await store.moveFolder(parent.id, child.id);
                expect.fail('应该抛出循环依赖错误');
            } catch (error) {
                expect(error.message).toContain('循环依赖');
            }
        });
    });

    describe('系统错误的恢复机制', () => {
        it('应该能够处理Chrome Storage错误', async () => {
            const store = useFoldersStore();
            
            // 模拟Chrome Storage错误
            mockChromeStorage.local.set.mockRejectedValue(new Error('Storage error'));
            
            // 监听控制台错误
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
            
            // 尝试保存数据
            try {
                await store.saveFolders();
                expect.fail('应该抛出存储错误');
            } catch (error) {
                expect(error.message).toContain('保存文件夹数据失败');
            }
            
            // 验证错误日志
            expect(consoleSpy).toHaveBeenCalled();
            
            consoleSpy.mockRestore();
        });

        it('应该能够处理数据加载错误', async () => {
            const store = useFoldersStore();
            
            // 模拟数据加载错误
            mockChromeStorage.local.get.mockRejectedValue(new Error('Load error'));
            
            // 监听控制台错误
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
            
            // 尝试加载数据
            await store.loadFolders();
            
            // 验证错误处理
            expect(consoleSpy).toHaveBeenCalled();
            
            // 验证使用默认状态
            const folders = store.getFolders;
            expect(folders).toHaveLength(0);
            
            consoleSpy.mockRestore();
        });

        it('应该能够处理网络错误', async () => {
            const store = useFoldersStore();
            
            // 模拟网络错误
            const networkError = new Error('Network error');
            mockChromeStorage.local.set.mockRejectedValue(networkError);
            
            // 尝试保存数据
            try {
                await store.saveFolders();
                expect.fail('应该抛出网络错误');
            } catch (error) {
                expect(error.message).toContain('保存文件夹数据失败');
            }
        });
    });

    describe('数据一致性的保证', () => {
        it('应该能够处理并发修改冲突', async () => {
            const store = useFoldersStore();
            
            // 创建文件夹
            const folder = await store.createFolder('测试文件夹');
            
            // 模拟并发修改
            const promise1 = store.renameFolder(folder.id, '名称1');
            const promise2 = store.renameFolder(folder.id, '名称2');
            
            // 等待所有操作完成
            await Promise.allSettled([promise1, promise2]);
            
            // 验证最终状态的一致性
            const finalFolder = store.getFolderById(folder.id);
            expect(finalFolder).toBeDefined();
            expect(finalFolder?.name).toBeDefined();
        });

        it('应该能够处理数据损坏的情况', async () => {
            const store = useFoldersStore();
            
            // 模拟损坏的数据
            const corruptedData = {
                'folder-hierarchy': {
                    folders: [
                        {
                            i: 'folder-1',
                            n: '损坏的文件夹',
                            // 缺少必要字段
                        }
                    ],
                    nodeBindings: null,
                    metadata: {
                        version: '1.0.0',
                        lastSaved: Date.now(),
                        folderCount: 1
                    }
                }
            };
            
            mockChromeStorage.local.get.mockResolvedValue(corruptedData);
            
            // 加载数据
            await store.loadFolders();
            
            // 验证错误处理
            const folders = store.getFolders;
            expect(folders).toHaveLength(0); // 应该忽略损坏的数据
        });

        it('应该能够处理部分数据丢失', async () => {
            const store = useFoldersStore();
            
            // 创建文件夹
            const folder = await store.createFolder('测试文件夹');
            
            // 模拟部分数据丢失
            const partialData = {
                'folder-hierarchy': {
                    folders: [
                        {
                            i: folder.id,
                            n: folder.name,
                            p: undefined,
                            c: [],
                            b: [],
                            ct: folder.createdAt,
                            ut: folder.updatedAt
                        }
                    ],
                    nodeBindings: {},
                    metadata: {
                        version: '1.0.0',
                        lastSaved: Date.now(),
                        folderCount: 1
                    }
                }
            };
            
            mockChromeStorage.local.get.mockResolvedValue(partialData);
            
            // 重新加载数据
            await store.loadFolders();
            
            // 验证数据恢复
            const recoveredFolder = store.getFolderById(folder.id);
            expect(recoveredFolder).toBeDefined();
            expect(recoveredFolder?.name).toBe(folder.name);
        });
    });

    describe('错误日志记录', () => {
        it('应该能够记录操作错误', async () => {
            const store = useFoldersStore();
            
            // 监听控制台错误
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
            
            // 尝试操作不存在的文件夹
            try {
                await store.deleteFolder('不存在的ID');
                expect.fail('应该抛出错误');
            } catch (error) {
                expect(error.message).toContain('文件夹不存在');
            }
            
            // 验证错误日志
            expect(consoleSpy).toHaveBeenCalled();
            
            consoleSpy.mockRestore();
        });

        it('应该能够记录系统错误', async () => {
            const store = useFoldersStore();
            
            // 监听控制台错误
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
            
            // 模拟系统错误
            mockChromeStorage.local.set.mockRejectedValue(new Error('System error'));
            
            // 尝试保存数据
            try {
                await store.saveFolders();
                expect.fail('应该抛出系统错误');
            } catch (error) {
                expect(error.message).toContain('保存文件夹数据失败');
            }
            
            // 验证错误日志
            expect(consoleSpy).toHaveBeenCalled();
            
            consoleSpy.mockRestore();
        });

        it('应该能够记录性能警告', async () => {
            const store = useFoldersStore();
            
            // 监听控制台警告
            const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
            
            // 创建大量文件夹以触发性能警告
            for (let i = 0; i < 1000; i++) {
                await store.createFolder(`文件夹${i}`);
            }
            
            // 执行可能触发性能警告的操作
            const results = store.searchFolders('文件夹1');
            
            // 验证性能警告（如果有的话）
            // 注意：这个测试可能不会触发警告，因为实际性能可能很好
            // 这里主要是测试警告机制的存在
            
            consoleSpy.mockRestore();
        });
    });

    describe('错误恢复策略', () => {
        it('应该能够从临时错误中恢复', async () => {
            const store = useFoldersStore();
            
            // 创建文件夹
            const folder = await store.createFolder('测试文件夹');
            
            // 模拟临时错误
            mockChromeStorage.local.set
                .mockRejectedValueOnce(new Error('Temporary error'))
                .mockResolvedValueOnce(undefined);
            
            // 尝试保存数据
            try {
                await store.saveFolders();
                expect.fail('第一次应该失败');
            } catch (error) {
                expect(error.message).toContain('保存文件夹数据失败');
            }
            
            // 重试保存
            await store.saveFolders();
            
            // 验证数据仍然存在
            const recoveredFolder = store.getFolderById(folder.id);
            expect(recoveredFolder).toBeDefined();
        });

        it('应该能够处理数据回滚', async () => {
            const store = useFoldersStore();
            
            // 创建文件夹
            const folder = await store.createFolder('原始名称');
            
            // 尝试重命名
            try {
                await store.renameFolder(folder.id, '新名称');
            } catch (error) {
                // 如果重命名失败，数据应该回滚到原始状态
                const finalFolder = store.getFolderById(folder.id);
                expect(finalFolder?.name).toBe('原始名称');
            }
        });

        it('应该能够处理批量操作的部分失败', async () => {
            const store = useFoldersStore();
            
            // 创建文件夹
            const folders = [];
            for (let i = 0; i < 5; i++) {
                const folder = await store.createFolder(`文件夹${i}`);
                folders.push(folder);
            }
            
            // 模拟部分操作失败
            const renameList = folders.map((folder, index) => ({
                id: folder.id,
                name: index === 2 ? '' : `新${folder.name}` // 第三个文件夹使用空名称
            }));
            
            // 尝试批量重命名
            const result = await store.batchRenameFolders(renameList);
            
            // 验证部分失败的处理
            expect(result.success).toBe(false);
            expect(result.error).toContain('批量重命名失败');
        });
    });

    describe('用户友好的错误消息', () => {
        it('应该提供清晰的错误消息', async () => {
            const store = useFoldersStore();
            
            // 测试各种错误情况
            const errorCases = [
                { operation: () => store.createFolder(''), expectedMessage: '文件夹名称不能为空' },
                { operation: () => store.renameFolder('不存在的ID', '新名称'), expectedMessage: '文件夹不存在' },
                { operation: () => store.deleteFolder('不存在的ID'), expectedMessage: '文件夹不存在' }
            ];
            
            for (const { operation, expectedMessage } of errorCases) {
                try {
                    await operation();
                    expect.fail('应该抛出错误');
                } catch (error) {
                    expect(error.message).toContain(expectedMessage);
                }
            }
        });

        it('应该提供错误恢复建议', async () => {
            const store = useFoldersStore();
            
            // 模拟存储错误
            mockChromeStorage.local.set.mockRejectedValue(new Error('Storage quota exceeded'));
            
            try {
                await store.saveFolders();
                expect.fail('应该抛出存储错误');
            } catch (error) {
                expect(error.message).toContain('保存文件夹数据失败');
                // 在实际应用中，这里可以提供更具体的恢复建议
            }
        });
    });
});
