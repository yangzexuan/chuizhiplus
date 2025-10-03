/**
 * FolderView组件简化测试
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import { nextTick } from 'vue';
import FolderView from '@/components/FolderView/FolderView.vue';
import { useFoldersStore } from '@/stores/folders';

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

describe('FolderView组件简化测试', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        vi.clearAllMocks();
    });

    describe('基本功能', () => {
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

        it('应该能够显示文件夹列表', async () => {
            const store = useFoldersStore();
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

    describe('交互功能', () => {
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
                props: {
                    folders: [folder]
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const folderItem = wrapper.find('.folder-item');
            await folderItem.trigger('contextmenu');

            expect(wrapper.emitted('folder-context-menu')).toBeTruthy();
            expect(wrapper.emitted('folder-context-menu')?.[0][0]).toEqual(folder);
        });
    });

    describe('搜索功能', () => {
        it('应该能够根据搜索查询过滤文件夹', async () => {
            const store = useFoldersStore();
            const folder1 = await store.createFolder('工作文件夹');
            const folder2 = await store.createFolder('学习文件夹');
            const folder3 = await store.createFolder('娱乐文件夹');
            
            const wrapper = mount(FolderView, {
                props: {
                    folders: [folder1, folder2, folder3],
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
    });

    describe('嵌套文件夹', () => {
        it('应该能够显示嵌套文件夹', async () => {
            const store = useFoldersStore();
            const parentFolder = await store.createFolder('父文件夹');
            const childFolder = await store.createFolder('子文件夹', parentFolder.id);
            
            // 手动构建嵌套结构
            const nestedParentFolder = {
                ...parentFolder,
                children: [childFolder]
            };
            
            const wrapper = mount(FolderView, {
                props: {
                    folders: [nestedParentFolder]
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const folderItems = wrapper.findAll('.folder-item');
            expect(folderItems).toHaveLength(2);
            
            // 检查文件夹名称
            const folderNames = folderItems.map(item => item.find('.folder-name').text());
            expect(folderNames).toContain('父文件夹');
            expect(folderNames).toContain('子文件夹');
        });
    });
});
