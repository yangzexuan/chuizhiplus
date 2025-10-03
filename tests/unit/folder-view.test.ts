/**
 * FolderView组件测试
 * 测试文件夹视图组件的功能
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import { nextTick } from 'vue';
import FolderView from '@/components/FolderView/FolderView.vue';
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

// Mock DragEvent
global.DragEvent = class DragEvent extends Event {
    dataTransfer: DataTransfer | null = null;
    constructor(type: string, eventInitDict?: DragEventInit) {
        super(type, eventInitDict);
        this.dataTransfer = eventInitDict?.dataTransfer || null;
    }
};

describe('FolderView组件', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        vi.clearAllMocks();
    });

    describe('文件夹列表展示', () => {
        it('应该能够显示文件夹列表', async () => {
            const store = useFoldersStore();
            
            // 创建测试文件夹
            const folder1 = await store.createFolder('工作文件夹');
            const folder2 = await store.createFolder('学习文件夹');
            
            const wrapper = mount(FolderView, {
                props: {
                    folders: [folder1, folder2]
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            expect(wrapper.find('.folder-list').exists()).toBe(true);
            expect(wrapper.findAll('.folder-item')).toHaveLength(2);
        });

        it('应该能够显示空状态', async () => {
            const wrapper = mount(FolderView, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            expect(wrapper.find('.empty-state').exists()).toBe(true);
            expect(wrapper.find('.empty-message').text()).toBe('暂无文件夹');
        });

        it('应该能够显示文件夹名称', async () => {
            const store = useFoldersStore();
            const folder = await store.createFolder('测试文件夹');
            
            const wrapper = mount(FolderView, {
                props: {
                    folders: [folder]
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const folderItem = wrapper.find('.folder-item');
            expect(folderItem.find('.folder-name').text()).toBe('测试文件夹');
        });
    });

    describe('文件夹交互功能', () => {
        it('应该能够处理文件夹点击事件', async () => {
            const store = useFoldersStore();
            const folder = await store.createFolder('测试文件夹');
            
            const wrapper = mount(FolderView, {
                props: {
                    folders: [folder]
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const folderItem = wrapper.find('.folder-item');
            await folderItem.trigger('click');

            expect(wrapper.emitted('folder-selected')).toBeTruthy();
            expect(wrapper.emitted('folder-selected')?.[0]).toEqual([folder]);
        });

        it('应该能够处理文件夹右键菜单事件', async () => {
            const store = useFoldersStore();
            const folder = await store.createFolder('测试文件夹');
            
            const wrapper = mount(FolderView, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const folderItem = wrapper.find('.folder-item');
            const mockEvent = new MouseEvent('contextmenu');
            await folderItem.trigger('contextmenu', mockEvent);

            expect(wrapper.emitted('folder-context-menu')).toBeTruthy();
            expect(wrapper.emitted('folder-context-menu')?.[0]).toEqual([folder, mockEvent]);
        });

        it('应该能够显示文件夹状态指示器', async () => {
            const store = useFoldersStore();
            const folder = await store.createFolder('测试文件夹');
            
            // 绑定一个节点到文件夹
            await store.bindNodeToFolder('test-node-1', folder.id);
            
            const wrapper = mount(FolderView, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const folderItem = wrapper.find('.folder-item');
            expect(folderItem.find('.folder-status').exists()).toBe(true);
            expect(folderItem.find('.bound-count').text()).toBe('1');
        });
    });

    describe('文件夹层级显示', () => {
        it('应该能够显示嵌套文件夹', async () => {
            const store = useFoldersStore();
            const parentFolder = await store.createFolder('父文件夹');
            const childFolder = await store.createFolder('子文件夹', parentFolder.id);
            
            const wrapper = mount(FolderView, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const folderItems = wrapper.findAll('.folder-item');
            expect(folderItems).toHaveLength(2);
            
            // 检查层级显示
            const parentItem = folderItems.find(item => 
                item.find('.folder-name').text() === '父文件夹'
            );
            const childItem = folderItems.find(item => 
                item.find('.folder-name').text() === '子文件夹'
            );
            
            expect(parentItem?.find('.folder-level-0').exists()).toBe(true);
            expect(childItem?.find('.folder-level-1').exists()).toBe(true);
        });

        it('应该能够展开/折叠文件夹', async () => {
            const store = useFoldersStore();
            const parentFolder = await store.createFolder('父文件夹');
            const childFolder = await store.createFolder('子文件夹', parentFolder.id);
            
            const wrapper = mount(FolderView, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const parentItem = wrapper.find('.folder-item');
            const expandButton = parentItem.find('.expand-button');
            
            // 初始状态应该是展开的
            expect(parentItem.find('.folder-children').isVisible()).toBe(true);
            
            // 点击折叠
            await expandButton.trigger('click');
            expect(parentItem.find('.folder-children').isVisible()).toBe(false);
            
            // 再次点击展开
            await expandButton.trigger('click');
            expect(parentItem.find('.folder-children').isVisible()).toBe(true);
        });
    });

    describe('文件夹搜索和过滤', () => {
        it('应该能够根据搜索查询过滤文件夹', async () => {
            const store = useFoldersStore();
            await store.createFolder('工作文件夹');
            await store.createFolder('学习文件夹');
            await store.createFolder('娱乐文件夹');
            
            const wrapper = mount(FolderView, {
                props: {
                    searchQuery: '工作'
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const folderItems = wrapper.findAll('.folder-item');
            expect(folderItems).toHaveLength(1);
            expect(folderItems[0].find('.folder-name').text()).toBe('工作文件夹');
        });

        it('应该能够高亮搜索匹配的文本', async () => {
            const store = useFoldersStore();
            await store.createFolder('工作文件夹');
            
            const wrapper = mount(FolderView, {
                props: {
                    searchQuery: '工作'
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const folderItem = wrapper.find('.folder-item');
            const highlightedText = folderItem.find('.highlighted-text');
            expect(highlightedText.exists()).toBe(true);
            expect(highlightedText.text()).toBe('工作');
        });
    });

    describe('文件夹拖拽功能', () => {
        it('应该能够处理文件夹拖拽开始事件', async () => {
            const store = useFoldersStore();
            const folder = await store.createFolder('测试文件夹');
            
            const wrapper = mount(FolderView, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const folderItem = wrapper.find('.folder-item');
            const mockEvent = new DragEvent('dragstart');
            
            await folderItem.trigger('dragstart', mockEvent);

            expect(wrapper.emitted('folder-drag-start')).toBeTruthy();
            expect(wrapper.emitted('folder-drag-start')?.[0]).toEqual([folder, mockEvent]);
        });

        it('应该能够处理文件夹拖拽结束事件', async () => {
            const store = useFoldersStore();
            const folder = await store.createFolder('测试文件夹');
            
            const wrapper = mount(FolderView, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const folderItem = wrapper.find('.folder-item');
            const mockEvent = new DragEvent('dragend');
            
            await folderItem.trigger('dragend', mockEvent);

            expect(wrapper.emitted('folder-drag-end')).toBeTruthy();
            expect(wrapper.emitted('folder-drag-end')?.[0]).toEqual([folder, mockEvent]);
        });
    });

    describe('响应式设计', () => {
        it('应该能够适应不同的屏幕尺寸', async () => {
            const store = useFoldersStore();
            await store.createFolder('测试文件夹');
            
            const wrapper = mount(FolderView, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const folderView = wrapper.find('.folder-view');
            expect(folderView.classes()).toContain('responsive');
        });

        it('应该能够处理大量文件夹的显示', async () => {
            const store = useFoldersStore();
            
            // 创建大量文件夹
            for (let i = 0; i < 100; i++) {
                await store.createFolder(`文件夹 ${i}`);
            }
            
            const wrapper = mount(FolderView, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const folderItems = wrapper.findAll('.folder-item');
            expect(folderItems).toHaveLength(100);
            
            // 检查虚拟滚动是否启用
            const folderList = wrapper.find('.folder-list');
            expect(folderList.classes()).toContain('virtual-scroll');
        });
    });
});
