/**
 * 数据迁移功能测试
 * 测试现有数据的自动迁移、数据结构版本管理等功能
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useFoldersStore } from '@/stores/folders';
import type { FolderStorageSchema, SerializedFolder } from '@/types/storage';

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

describe('数据迁移功能', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        vi.clearAllMocks();
    });

    describe('现有数据的自动迁移', () => {
        it('应该能够迁移v0.9.0版本的数据', async () => {
            const store = useFoldersStore();
            
            // 模拟v0.9.0版本的数据结构
            const oldData: FolderStorageSchema = {
                'folder-hierarchy': {
                    folders: [
                        {
                            i: 'folder-1',
                            n: '旧文件夹1',
                            p: undefined,
                            c: ['folder-2'],
                            b: ['node-1', 'node-2'],
                            ct: Date.now() - 86400000,
                            ut: Date.now() - 3600000
                        },
                        {
                            i: 'folder-2',
                            n: '旧文件夹2',
                            p: 'folder-1',
                            c: [],
                            b: ['node-3'],
                            ct: Date.now() - 43200000,
                            ut: Date.now() - 1800000
                        }
                    ],
                    nodeBindings: {
                        'node-1': 'folder-1',
                        'node-2': 'folder-1',
                        'node-3': 'folder-2'
                    },
                    metadata: {
                        version: '0.9.0',
                        lastSaved: Date.now() - 1800000,
                        folderCount: 2
                    }
                }
            };
            
            mockChromeStorage.local.get.mockResolvedValue(oldData);
            
            // 加载数据
            await store.loadFolders();
            
            // 验证数据迁移
            const folders = store.getFolders;
            expect(folders).toHaveLength(2);
            
            const folder1 = folders.find(f => f.id === 'folder-1');
            const folder2 = folders.find(f => f.id === 'folder-2');
            
            expect(folder1?.name).toBe('旧文件夹1');
            expect(folder1?.parentId).toBeUndefined();
            expect(folder1?.children).toHaveLength(1);
            expect(folder1?.children[0].id).toBe('folder-2');
            
            expect(folder2?.name).toBe('旧文件夹2');
            expect(folder2?.parentId).toBe('folder-1');
            expect(folder2?.children).toHaveLength(0);
            
            // 验证节点绑定
            expect(store.nodeBindings.get('node-1')).toBe('folder-1');
            expect(store.nodeBindings.get('node-2')).toBe('folder-1');
            expect(store.nodeBindings.get('node-3')).toBe('folder-2');
        });

        it('应该能够迁移v1.0.0版本的数据', async () => {
            const store = useFoldersStore();
            
            // 模拟v1.0.0版本的数据结构
            const currentData: FolderStorageSchema = {
                'folder-hierarchy': {
                    folders: [
                        {
                            i: 'folder-1',
                            n: '当前文件夹1',
                            p: undefined,
                            c: ['folder-2'],
                            b: ['node-1'],
                            ct: Date.now() - 86400000,
                            ut: Date.now() - 3600000
                        },
                        {
                            i: 'folder-2',
                            n: '子文件夹1',
                            p: 'folder-1',
                            c: [],
                            b: [],
                            ct: Date.now() - 43200000,
                            ut: Date.now() - 1800000
                        }
                    ],
                    nodeBindings: {
                        'node-1': 'folder-1'
                    },
                    metadata: {
                        version: '1.0.0',
                        lastSaved: Date.now() - 1800000,
                        folderCount: 2
                    }
                }
            };
            
            mockChromeStorage.local.get.mockResolvedValue(currentData);
            
            // 加载数据
            await store.loadFolders();
            
            // 验证数据加载
            const folders = store.getFolders;
            expect(folders).toHaveLength(2);
            
            const folder = folders[0];
            expect(folder.name).toBe('当前文件夹1');
            expect(folder.parentId).toBeUndefined();
            expect(folder.children).toHaveLength(1);
            
            // 验证节点绑定
            expect(store.nodeBindings.get('node-1')).toBe('folder-1');
        });

        it('应该能够处理空数据的情况', async () => {
            const store = useFoldersStore();
            
            // 模拟空数据
            mockChromeStorage.local.get.mockResolvedValue({});
            
            // 加载数据
            await store.loadFolders();
            
            // 验证默认状态
            const folders = store.getFolders;
            expect(folders).toHaveLength(0);
            expect(store.nodeBindings.size).toBe(0);
        });
    });

    describe('数据结构版本管理', () => {
        it('应该能够检测数据版本并执行相应迁移', async () => {
            const store = useFoldersStore();
            
            // 模拟不同版本的数据
            const v0_9_0_Data: FolderStorageSchema = {
                'folder-hierarchy': {
                    folders: [],
                    nodeBindings: {},
                    metadata: {
                        version: '0.9.0',
                        lastSaved: Date.now(),
                        folderCount: 0
                    }
                }
            };
            
            mockChromeStorage.local.get.mockResolvedValue(v0_9_0_Data);
            
            // 加载数据
            await store.loadFolders();
            
            // 验证版本检测
            expect(store.metadata.version).toBe('1.0.0'); // 应该升级到当前版本
        });

        it('应该能够处理未知版本的数据', async () => {
            const store = useFoldersStore();
            
            // 模拟未知版本的数据
            const unknownVersionData: FolderStorageSchema = {
                'folder-hierarchy': {
                    folders: [
                        {
                            i: 'folder-1',
                            n: '未知版本文件夹',
                            p: undefined,
                            c: [],
                            b: [],
                            ct: Date.now(),
                            ut: Date.now()
                        }
                    ],
                    nodeBindings: {},
                    metadata: {
                        version: '2.0.0', // 未来版本
                        lastSaved: Date.now(),
                        folderCount: 1
                    }
                }
            };
            
            mockChromeStorage.local.get.mockResolvedValue(unknownVersionData);
            
            // 加载数据
            await store.loadFolders();
            
            // 验证数据仍然能够加载
            const folders = store.getFolders;
            expect(folders).toHaveLength(1);
            expect(folders[0].name).toBe('未知版本文件夹');
        });
    });

    describe('数据迁移的错误处理', () => {
        it('应该能够处理损坏的数据', async () => {
            const store = useFoldersStore();
            
            // 清理store状态
            store.folders = [];
            store.nodeBindings = new Map();
            
            // 模拟损坏的数据
            const corruptedData = {
                'folder-hierarchy': {
                    folders: 'invalid-format', // 故意使用错误格式
                    nodeBindings: {},
                    metadata: {
                        version: '1.0.0',
                        lastSaved: Date.now(),
                        folderCount: 0
                    }
                }
            };
            
            mockChromeStorage.local.get.mockResolvedValue(corruptedData);
            
            // 加载数据
            await store.loadFolders();
            
            // 验证错误处理
            const folders = store.getFolders;
            expect(folders).toHaveLength(0); // 应该忽略损坏的数据
            expect(store.nodeBindings.size).toBe(0);
        });

        it('应该能够处理Chrome Storage错误', async () => {
            const store = useFoldersStore();
            
            // 模拟Chrome Storage错误
            mockChromeStorage.local.get.mockRejectedValue(new Error('Storage error'));
            
            // 加载数据
            await store.loadFolders();
            
            // 验证错误处理
            const folders = store.getFolders;
            expect(folders).toHaveLength(0); // 应该使用默认状态
            expect(store.nodeBindings.size).toBe(0);
        });

        it('应该能够处理数据格式错误', async () => {
            const store = useFoldersStore();
            
            // 模拟格式错误的数据
            const invalidData = {
                'folder-hierarchy': 'invalid-format' // 应该是对象
            };
            
            mockChromeStorage.local.get.mockResolvedValue(invalidData);
            
            // 加载数据
            await store.loadFolders();
            
            // 验证错误处理
            const folders = store.getFolders;
            expect(folders).toHaveLength(0); // 应该使用默认状态
        });
    });

    describe('数据迁移的用户通知', () => {
        it('应该能够记录数据迁移日志', async () => {
            const store = useFoldersStore();
            
            // 模拟旧版本数据
            const oldData: FolderStorageSchema = {
                'folder-hierarchy': {
                    folders: [],
                    nodeBindings: {},
                    metadata: {
                        version: '0.9.0',
                        lastSaved: Date.now(),
                        folderCount: 0
                    }
                }
            };
            
            mockChromeStorage.local.get.mockResolvedValue(oldData);
            
            // 监听控制台日志
            const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
            
            // 加载数据
            await store.loadFolders();
            
            // 验证迁移日志
            expect(consoleSpy).toHaveBeenCalledWith(
                expect.stringContaining('数据迁移')
            );
            
            consoleSpy.mockRestore();
        });

        it('应该能够处理迁移失败的情况', async () => {
            const store = useFoldersStore();
            
            // 模拟迁移失败
            mockChromeStorage.local.get.mockRejectedValue(new Error('Migration failed'));
            
            // 监听控制台错误
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
            
            // 加载数据
            await store.loadFolders();
            
            // 验证错误日志
            expect(consoleSpy).toHaveBeenCalledWith(
                '加载文件夹数据失败:',
                expect.any(Error)
            );
            
            consoleSpy.mockRestore();
        });
    });

    describe('数据迁移的性能', () => {
        it('应该能够快速迁移大量数据', async () => {
            const store = useFoldersStore();
            
            // 创建大量数据
            const largeData: FolderStorageSchema = {
                'folder-hierarchy': {
                    folders: Array.from({ length: 1000 }, (_, i) => ({
                        i: `folder-${i}`,
                        n: `文件夹${i}`,
                        p: i > 0 ? `folder-${i - 1}` : undefined,
                        c: [],
                        b: [],
                        ct: Date.now(),
                        ut: Date.now()
                    })),
                    nodeBindings: {},
                    metadata: {
                        version: '1.0.0',
                        lastSaved: Date.now(),
                        folderCount: 1000
                    }
                }
            };
            
            mockChromeStorage.local.get.mockResolvedValue(largeData);
            
            const startTime = Date.now();
            
            // 加载数据
            await store.loadFolders();
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // 性能要求：1000个文件夹的迁移应该在1秒内完成
            expect(duration).toBeLessThan(1000);
            
            // 验证数据完整性
            const folders = store.getFolders;
            expect(folders).toHaveLength(1000);
        });
    });
});
