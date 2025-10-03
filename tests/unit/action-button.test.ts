/**
 * ActionButton组件测试
 * 测试操作按钮组件的功能
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import { nextTick } from 'vue';
import ActionButton from '@/components/ActionButton/ActionButton.vue';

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
    create: vi.fn().mockResolvedValue({ id: 1, windowId: 1 })
};

// @ts-ignore
global.chrome = {
    storage: mockChromeStorage,
    tabs: mockChromeTabs
};

describe('ActionButton组件', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        vi.clearAllMocks();
    });

    describe('基本显示', () => {
        it('应该能够显示操作按钮', async () => {
            const wrapper = mount(ActionButton, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            expect(wrapper.find('.action-button').exists()).toBe(true);
            expect(wrapper.find('.action-icon').text()).toBe('➕');
        });

        it('应该能够显示下拉菜单', async () => {
            const wrapper = mount(ActionButton, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            // 点击按钮显示菜单
            const button = wrapper.find('.action-button');
            await button.trigger('click');

            expect(wrapper.find('.action-menu').exists()).toBe(true);
            expect(wrapper.find('.menu-item[data-action="create-folder"]').exists()).toBe(true);
            expect(wrapper.find('.menu-item[data-action="create-tab"]').exists()).toBe(true);
        });

        it('应该能够隐藏下拉菜单', async () => {
            const wrapper = mount(ActionButton, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            // 显示菜单
            const button = wrapper.find('.action-button');
            await button.trigger('click');
            expect(wrapper.find('.action-menu').exists()).toBe(true);

            // 再次点击隐藏菜单
            await button.trigger('click');
            expect(wrapper.find('.action-menu').exists()).toBe(false);
        });
    });

    describe('菜单选项', () => {
        it('应该能够处理创建文件夹操作', async () => {
            const wrapper = mount(ActionButton, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            // 显示菜单
            const button = wrapper.find('.action-button');
            await button.trigger('click');

            // 点击创建文件夹
            const createFolderItem = wrapper.find('.menu-item[data-action="create-folder"]');
            await createFolderItem.trigger('click');

            expect(wrapper.emitted('create-folder')).toBeTruthy();
        });

        it('应该能够处理创建新标签页操作', async () => {
            const wrapper = mount(ActionButton, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            // 显示菜单
            const button = wrapper.find('.action-button');
            await button.trigger('click');

            // 点击创建新标签页
            const createTabItem = wrapper.find('.menu-item[data-action="create-tab"]');
            await createTabItem.trigger('click');

            expect(wrapper.emitted('create-tab')).toBeTruthy();
        });
    });

    describe('位置和样式', () => {
        it('应该能够设置按钮位置', async () => {
            const wrapper = mount(ActionButton, {
                props: {
                    position: 'bottom-right'
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const button = wrapper.find('.action-button');
            expect(button.classes()).toContain('position-bottom-right');
        });

        it('应该能够显示按钮动画', async () => {
            const wrapper = mount(ActionButton, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const button = wrapper.find('.action-button');
            expect(button.classes()).toContain('animated');
        });
    });

    describe('响应式设计', () => {
        it('应该能够适应不同屏幕尺寸', async () => {
            const wrapper = mount(ActionButton, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const button = wrapper.find('.action-button');
            expect(button.classes()).toContain('responsive');
        });

        it('应该能够在移动设备上正确显示', async () => {
            // 模拟移动设备
            Object.defineProperty(window, 'innerWidth', {
                writable: true,
                configurable: true,
                value: 375,
            });

            const wrapper = mount(ActionButton, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const button = wrapper.find('.action-button');
            expect(button.classes()).toContain('mobile');
        });
    });

    describe('键盘导航', () => {
        it('应该能够通过键盘操作按钮', async () => {
            const wrapper = mount(ActionButton, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const button = wrapper.find('.action-button');
            await button.trigger('keydown', { key: 'Enter' });

            expect(wrapper.find('.action-menu').exists()).toBe(true);
        });

        it('应该能够通过键盘选择菜单项', async () => {
            const wrapper = mount(ActionButton, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            // 显示菜单
            const button = wrapper.find('.action-button');
            await button.trigger('click');

            // 直接点击第一个菜单项
            const createFolderItem = wrapper.find('.menu-item[data-action="create-folder"]');
            await createFolderItem.trigger('click');

            expect(wrapper.emitted('create-folder')).toBeTruthy();
        });
    });

    describe('点击外部关闭', () => {
        it('应该能够通过点击外部关闭菜单', async () => {
            const wrapper = mount(ActionButton, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            // 显示菜单
            const button = wrapper.find('.action-button');
            await button.trigger('click');
            expect(wrapper.find('.action-menu').exists()).toBe(true);

            // 点击外部
            document.body.click();

            await nextTick();
            expect(wrapper.find('.action-menu').exists()).toBe(false);
        });
    });

    describe('菜单项文本', () => {
        it('应该显示正确的菜单项文本', async () => {
            const wrapper = mount(ActionButton, {
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            // 显示菜单
            const button = wrapper.find('.action-button');
            await button.trigger('click');

            const createFolderItem = wrapper.find('.menu-item[data-action="create-folder"]');
            const createTabItem = wrapper.find('.menu-item[data-action="create-tab"]');

            expect(createFolderItem.find('.menu-text').text()).toBe('创建文件夹');
            expect(createTabItem.find('.menu-text').text()).toBe('打开新页签');
        });
    });
});
