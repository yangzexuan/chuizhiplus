/**
 * FolderView组件调试测试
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

describe('FolderView组件调试', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        vi.clearAllMocks();
    });

    it('应该能够显示组件结构', async () => {
        const wrapper = mount(FolderView, {
            global: {
                plugins: [createPinia()]
            }
        });

        await nextTick();

        console.log('组件HTML:', wrapper.html());
        console.log('是否有空状态:', wrapper.find('.empty-state').exists());
        console.log('是否有文件夹列表:', wrapper.find('.folder-list').exists());
        
        expect(wrapper.find('.folder-view').exists()).toBe(true);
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

    it('应该能够创建文件夹并显示', async () => {
        const pinia = createPinia();
        const store = useFoldersStore();
        
        // 创建测试文件夹
        const folder = await store.createFolder('测试文件夹');
        console.log('创建的文件夹:', folder);
        console.log('Store中的文件夹:', store.getFolders);
        console.log('根文件夹:', store.getRootFolders);
        
        const wrapper = mount(FolderView, {
            props: {
                folders: [folder]
            },
            global: {
                plugins: [pinia]
            }
        });

        await nextTick();

        console.log('组件HTML:', wrapper.html());
        console.log('可见文件夹:', wrapper.vm.visibleFolders);
        
        expect(wrapper.find('.folder-list').exists()).toBe(true);
        expect(wrapper.findAll('.folder-item')).toHaveLength(1);
    });
});
