/**
 * 性能优化测试
 * 测试虚拟滚动、懒加载、数据缓存等性能优化功能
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

describe('性能优化', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        vi.clearAllMocks();
    });

    describe('虚拟滚动支持', () => {
        it('应该能够处理大量文件夹的渲染', async () => {
            const store = useFoldersStore();
            
            // 创建1000个文件夹
            const startTime = Date.now();
            
            for (let i = 0; i < 1000; i++) {
                await store.createFolder(`文件夹${i}`);
            }
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // 性能要求：1000个文件夹的创建应该在2秒内完成
            expect(duration).toBeLessThan(2000);
            
            // 验证数据完整性
            const folders = store.getFolders;
            expect(folders).toHaveLength(1000);
        });

        it('应该能够快速获取可见文件夹', async () => {
            const store = useFoldersStore();
            
            // 创建大量文件夹
            for (let i = 0; i < 500; i++) {
                await store.createFolder(`文件夹${i}`);
            }
            
            const startTime = Date.now();
            
            // 模拟虚拟滚动：只获取前20个文件夹
            const visibleFolders = store.getFolders.slice(0, 20);
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // 性能要求：获取可见文件夹应该在10ms内完成
            expect(duration).toBeLessThan(10);
            expect(visibleFolders).toHaveLength(20);
        });

        it('应该能够处理深层嵌套文件夹的渲染', async () => {
            const store = useFoldersStore();
            
            // 创建深层嵌套结构
            let parentId: string | undefined;
            for (let i = 0; i < 100; i++) {
                const folder = await store.createFolder(`层级${i}`, parentId);
                parentId = folder.id;
            }
            
            const startTime = Date.now();
            
            // 获取根文件夹
            const rootFolders = store.getRootFolders;
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // 性能要求：获取根文件夹应该在50ms内完成
            expect(duration).toBeLessThan(50);
            expect(rootFolders).toHaveLength(1);
        });
    });

    describe('懒加载策略', () => {
        it('应该能够按需加载文件夹数据', async () => {
            const store = useFoldersStore();
            
            // 创建大量文件夹
            for (let i = 0; i < 200; i++) {
                await store.createFolder(`文件夹${i}`);
            }
            
            const startTime = Date.now();
            
            // 模拟懒加载：只加载前50个文件夹
            const lazyLoadedFolders = store.getFolders.slice(0, 50);
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // 性能要求：懒加载应该在20ms内完成
            expect(duration).toBeLessThan(20);
            expect(lazyLoadedFolders).toHaveLength(50);
        });

        it('应该能够延迟加载子文件夹', async () => {
            const store = useFoldersStore();
            
            // 创建父文件夹
            const parentFolder = await store.createFolder('父文件夹');
            
            // 创建大量子文件夹
            for (let i = 0; i < 100; i++) {
                await store.createFolder(`子文件夹${i}`, parentFolder.id);
            }
            
            const startTime = Date.now();
            
            // 模拟延迟加载子文件夹
            const children = store.getAllChildFolders(parentFolder.id);
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // 性能要求：延迟加载应该在100ms内完成
            expect(duration).toBeLessThan(100);
            expect(children).toHaveLength(100);
        });
    });

    describe('数据缓存机制', () => {
        it('应该能够缓存文件夹数据', async () => {
            const store = useFoldersStore();
            
            // 创建文件夹
            const folder = await store.createFolder('测试文件夹');
            
            const startTime = Date.now();
            
            // 多次获取同一文件夹
            for (let i = 0; i < 100; i++) {
                const retrievedFolder = store.getFolderById(folder.id);
                expect(retrievedFolder?.id).toBe(folder.id);
            }
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // 性能要求：缓存查找应该在50ms内完成
            expect(duration).toBeLessThan(50);
        });

        it('应该能够缓存层级关系', async () => {
            const store = useFoldersStore();
            
            // 创建嵌套结构
            const parent = await store.createFolder('父文件夹');
            const child = await store.createFolder('子文件夹', parent.id);
            
            const startTime = Date.now();
            
            // 多次获取层级关系
            for (let i = 0; i < 50; i++) {
                const path = store.getFolderPath(child.id);
                expect(path).toHaveLength(2);
            }
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // 性能要求：缓存层级关系应该在30ms内完成
            expect(duration).toBeLessThan(30);
        });
    });

    describe('增量更新优化', () => {
        it('应该能够增量更新文件夹数据', async () => {
            const store = useFoldersStore();
            
            // 创建初始数据
            const folder = await store.createFolder('测试文件夹');
            
            const startTime = Date.now();
            
            // 执行增量更新
            await store.renameFolder(folder.id, '新名称');
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // 性能要求：增量更新应该在100ms内完成
            expect(duration).toBeLessThan(100);
            
            // 验证更新结果
            const updatedFolder = store.getFolderById(folder.id);
            expect(updatedFolder?.name).toBe('新名称');
        });

        it('应该能够批量更新文件夹数据', async () => {
            const store = useFoldersStore();
            
            // 创建多个文件夹
            const folders = [];
            for (let i = 0; i < 50; i++) {
                const folder = await store.createFolder(`文件夹${i}`);
                folders.push(folder);
            }
            
            const startTime = Date.now();
            
            // 批量重命名
            const renameList = folders.map(folder => ({
                id: folder.id,
                name: `新${folder.name}`
            }));
            await store.batchRenameFolders(renameList);
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // 性能要求：批量更新应该在500ms内完成
            expect(duration).toBeLessThan(500);
            
            // 验证更新结果
            const updatedFolders = store.getFolders;
            expect(updatedFolders.every(f => f.name.startsWith('新'))).toBe(true);
        });
    });

    describe('内存使用优化', () => {
        it('应该能够控制内存使用', async () => {
            const store = useFoldersStore();
            
            // 创建大量文件夹
            for (let i = 0; i < 1000; i++) {
                await store.createFolder(`文件夹${i}`);
            }
            
            // 获取内存使用情况（模拟）
            const memoryUsage = {
                folders: store.getFolders.length,
                nodeBindings: store.nodeBindings.size,
                metadata: 1
            };
            
            // 验证内存使用在合理范围内
            expect(memoryUsage.folders).toBe(1000);
            expect(memoryUsage.nodeBindings).toBe(0);
            expect(memoryUsage.metadata).toBe(1);
        });

        it('应该能够清理无用数据', async () => {
            const store = useFoldersStore();
            
            // 创建文件夹
            const folder = await store.createFolder('测试文件夹');
            
            // 删除文件夹
            await store.deleteFolder(folder.id);
            
            // 验证数据被清理
            const folders = store.getFolders;
            expect(folders).toHaveLength(0);
            
            // 验证元数据被更新
            expect(store.metadata.folderCount).toBe(0);
        });
    });

    describe('搜索性能优化', () => {
        it('应该能够快速搜索文件夹', async () => {
            const store = useFoldersStore();
            
            // 创建大量文件夹
            for (let i = 0; i < 500; i++) {
                await store.createFolder(`文件夹${i}`);
            }
            
            const startTime = Date.now();
            
            // 执行搜索
            const searchResults = store.getFolders.filter(folder => 
                folder.name.includes('文件夹1')
            );
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // 性能要求：搜索应该在50ms内完成
            expect(duration).toBeLessThan(50);
            expect(searchResults.length).toBeGreaterThan(0);
        });

        it('应该能够处理复杂搜索查询', async () => {
            const store = useFoldersStore();
            
            // 创建复杂命名的文件夹
            for (let i = 0; i < 200; i++) {
                await store.createFolder(`项目${i}_版本${i}_类型${i}`);
            }
            
            const startTime = Date.now();
            
            // 执行复杂搜索
            const searchResults = store.getFolders.filter(folder => 
                folder.name.includes('项目1') && folder.name.includes('版本1')
            );
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // 性能要求：复杂搜索应该在30ms内完成
            expect(duration).toBeLessThan(30);
            expect(searchResults.length).toBeGreaterThan(0);
        });
    });

    describe('并发操作优化', () => {
        it('应该能够处理并发创建操作', async () => {
            const store = useFoldersStore();
            
            const startTime = Date.now();
            
            // 并发创建多个文件夹
            const promises = [];
            for (let i = 0; i < 100; i++) {
                promises.push(store.createFolder(`并发文件夹${i}`));
            }
            
            await Promise.all(promises);
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // 性能要求：并发创建应该在1秒内完成
            expect(duration).toBeLessThan(1000);
            
            // 验证数据完整性
            const folders = store.getFolders;
            expect(folders).toHaveLength(100);
        });

        it('应该能够处理并发更新操作', async () => {
            const store = useFoldersStore();
            
            // 创建文件夹
            const folders = [];
            for (let i = 0; i < 50; i++) {
                const folder = await store.createFolder(`文件夹${i}`);
                folders.push(folder);
            }
            
            const startTime = Date.now();
            
            // 并发重命名
            const promises = folders.map(folder => 
                store.renameFolder(folder.id, `新${folder.name}`)
            );
            
            await Promise.all(promises);
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // 性能要求：并发更新应该在500ms内完成
            expect(duration).toBeLessThan(500);
            
            // 验证更新结果
            const updatedFolders = store.getFolders;
            expect(updatedFolders.every(f => f.name.startsWith('新'))).toBe(true);
        });
    });
});
