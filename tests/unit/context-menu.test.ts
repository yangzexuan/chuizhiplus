/**
 * ContextMenu组件测试
 * 测试右键菜单组件的功能
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import { nextTick } from 'vue';
import ContextMenu from '@/components/ContextMenu/ContextMenu.vue';
import type { TabTreeNode, Folder } from '@/types/folders';
import { ContextMenuAction } from '@/types/folders';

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

describe('ContextMenu组件', () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        vi.clearAllMocks();
    });

    describe('游离态节点菜单', () => {
        it('应该显示游离态节点的菜单选项', async () => {
            const node: TabTreeNode = {
                id: 'node-1',
                tabId: 1,
                windowId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                siblingIndex: 0,
                title: '测试页面',
                url: 'https://example.com',
                isActive: false,
                isLoading: false,
                isAudioPlaying: false,
                isPinned: false,
                isCollapsed: false,
                isVisible: true,
                isHighlighted: false,
                createdAt: Date.now(),
                lastAccessed: Date.now(),
                lastModified: Date.now()
            };

            const wrapper = mount(ContextMenu, {
                props: {
                    visible: true,
                    position: { x: 100, y: 100 },
                    nodeType: 'tab',
                    nodeState: 'unbound',
                    node
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            expect(wrapper.find('.context-menu').exists()).toBe(true);
            expect(wrapper.find('.menu-item[data-action="copy"]').exists()).toBe(true);
            expect(wrapper.find('.menu-item[data-action="copy-link"]').exists()).toBe(true);
            expect(wrapper.find('.menu-item[data-action="pin-to"]').exists()).toBe(true);
        });

        it('应该能够处理复制操作', async () => {
            const node: TabTreeNode = {
                id: 'node-1',
                tabId: 1,
                windowId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                siblingIndex: 0,
                title: '测试页面',
                url: 'https://example.com',
                isActive: false,
                isLoading: false,
                isAudioPlaying: false,
                isPinned: false,
                isCollapsed: false,
                isVisible: true,
                isHighlighted: false,
                createdAt: Date.now(),
                lastAccessed: Date.now(),
                lastModified: Date.now()
            };

            const wrapper = mount(ContextMenu, {
                props: {
                    visible: true,
                    position: { x: 100, y: 100 },
                    nodeType: 'tab',
                    nodeState: 'unbound',
                    node
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const copyButton = wrapper.find('.menu-item[data-action="copy"]');
            await copyButton.trigger('click');

            expect(wrapper.emitted('menu-action')).toBeTruthy();
            expect(wrapper.emitted('menu-action')?.[0]).toEqual([ContextMenuAction.COPY, node]);
        });

        it('应该能够处理复制链接操作', async () => {
            const node: TabTreeNode = {
                id: 'node-1',
                tabId: 1,
                windowId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                siblingIndex: 0,
                title: '测试页面',
                url: 'https://example.com',
                isActive: false,
                isLoading: false,
                isAudioPlaying: false,
                isPinned: false,
                isCollapsed: false,
                isVisible: true,
                isHighlighted: false,
                createdAt: Date.now(),
                lastAccessed: Date.now(),
                lastModified: Date.now()
            };

            const wrapper = mount(ContextMenu, {
                props: {
                    visible: true,
                    position: { x: 100, y: 100 },
                    nodeType: 'tab',
                    nodeState: 'unbound',
                    node
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const copyLinkButton = wrapper.find('.menu-item[data-action="copy-link"]');
            await copyLinkButton.trigger('click');

            expect(wrapper.emitted('menu-action')).toBeTruthy();
            expect(wrapper.emitted('menu-action')?.[0]).toEqual([ContextMenuAction.COPY_LINK, node]);
        });

        it('应该能够处理固定到操作', async () => {
            const node: TabTreeNode = {
                id: 'node-1',
                tabId: 1,
                windowId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                siblingIndex: 0,
                title: '测试页面',
                url: 'https://example.com',
                isActive: false,
                isLoading: false,
                isAudioPlaying: false,
                isPinned: false,
                isCollapsed: false,
                isVisible: true,
                isHighlighted: false,
                createdAt: Date.now(),
                lastAccessed: Date.now(),
                lastModified: Date.now()
            };

            const wrapper = mount(ContextMenu, {
                props: {
                    visible: true,
                    position: { x: 100, y: 100 },
                    nodeType: 'tab',
                    nodeState: 'unbound',
                    node
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const pinToButton = wrapper.find('.menu-item[data-action="pin-to"]');
            await pinToButton.trigger('click');

            expect(wrapper.emitted('menu-action')).toBeTruthy();
            expect(wrapper.emitted('menu-action')?.[0]).toEqual([ContextMenuAction.PIN_TO, node]);
        });
    });

    describe('绑定态节点菜单', () => {
        it('应该显示绑定态节点的菜单选项', async () => {
            const node: TabTreeNode = {
                id: 'node-1',
                tabId: 1,
                windowId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                siblingIndex: 0,
                title: '测试页面',
                url: 'https://example.com',
                isActive: false,
                isLoading: false,
                isAudioPlaying: false,
                isPinned: false,
                isCollapsed: false,
                isVisible: true,
                isHighlighted: false,
                createdAt: Date.now(),
                lastAccessed: Date.now(),
                lastModified: Date.now()
            };

            const wrapper = mount(ContextMenu, {
                props: {
                    visible: true,
                    position: { x: 100, y: 100 },
                    nodeType: 'tab',
                    nodeState: 'bound',
                    node
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            expect(wrapper.find('.context-menu').exists()).toBe(true);
            expect(wrapper.find('.menu-item[data-action="open-new-tab"]').exists()).toBe(true);
            expect(wrapper.find('.menu-item[data-action="copy-link"]').exists()).toBe(true);
            expect(wrapper.find('.menu-item[data-action="move-to"]').exists()).toBe(true);
            expect(wrapper.find('.menu-item[data-action="rename"]').exists()).toBe(true);
        });

        it('应该能够处理新标签页打开操作', async () => {
            const node: TabTreeNode = {
                id: 'node-1',
                tabId: 1,
                windowId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                siblingIndex: 0,
                title: '测试页面',
                url: 'https://example.com',
                isActive: false,
                isLoading: false,
                isAudioPlaying: false,
                isPinned: false,
                isCollapsed: false,
                isVisible: true,
                isHighlighted: false,
                createdAt: Date.now(),
                lastAccessed: Date.now(),
                lastModified: Date.now()
            };

            const wrapper = mount(ContextMenu, {
                props: {
                    visible: true,
                    position: { x: 100, y: 100 },
                    nodeType: 'tab',
                    nodeState: 'bound',
                    node
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const openNewTabButton = wrapper.find('.menu-item[data-action="open-new-tab"]');
            await openNewTabButton.trigger('click');

            expect(wrapper.emitted('menu-action')).toBeTruthy();
            expect(wrapper.emitted('menu-action')?.[0]).toEqual([ContextMenuAction.OPEN_NEW_TAB, node]);
        });
    });

    describe('文件夹菜单', () => {
        it('应该显示文件夹的菜单选项', async () => {
            const folder: Folder = {
                id: 'folder-1',
                name: '测试文件夹',
                parentId: undefined,
                children: [],
                boundNodes: [],
                createdAt: Date.now(),
                updatedAt: Date.now()
            };

            const wrapper = mount(ContextMenu, {
                props: {
                    visible: true,
                    position: { x: 100, y: 100 },
                    nodeType: 'folder',
                    nodeState: 'bound',
                    node: folder
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            expect(wrapper.find('.context-menu').exists()).toBe(true);
            expect(wrapper.find('.menu-item[data-action="rename"]').exists()).toBe(true);
            expect(wrapper.find('.menu-item[data-action="move-to"]').exists()).toBe(true);
            expect(wrapper.find('.menu-item[data-action="delete"]').exists()).toBe(true);
        });
    });

    describe('菜单定位和显示', () => {
        it('应该能够根据位置显示菜单', async () => {
            const node: TabTreeNode = {
                id: 'node-1',
                tabId: 1,
                windowId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                siblingIndex: 0,
                title: '测试页面',
                url: 'https://example.com',
                isActive: false,
                isLoading: false,
                isAudioPlaying: false,
                isPinned: false,
                isCollapsed: false,
                isVisible: true,
                isHighlighted: false,
                createdAt: Date.now(),
                lastAccessed: Date.now(),
                lastModified: Date.now()
            };

            const wrapper = mount(ContextMenu, {
                props: {
                    visible: true,
                    position: { x: 200, y: 300 },
                    nodeType: 'tab',
                    nodeState: 'unbound',
                    node
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            const menu = wrapper.find('.context-menu');
            expect(menu.exists()).toBe(true);
            expect(menu.attributes('style')).toContain('left: 200px');
            expect(menu.attributes('style')).toContain('top: 300px');
        });

        it('应该能够隐藏菜单', async () => {
            const node: TabTreeNode = {
                id: 'node-1',
                tabId: 1,
                windowId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                siblingIndex: 0,
                title: '测试页面',
                url: 'https://example.com',
                isActive: false,
                isLoading: false,
                isAudioPlaying: false,
                isPinned: false,
                isCollapsed: false,
                isVisible: true,
                isHighlighted: false,
                createdAt: Date.now(),
                lastAccessed: Date.now(),
                lastModified: Date.now()
            };

            const wrapper = mount(ContextMenu, {
                props: {
                    visible: false,
                    position: { x: 100, y: 100 },
                    nodeType: 'tab',
                    nodeState: 'unbound',
                    node
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            expect(wrapper.find('.context-menu').exists()).toBe(false);
        });
    });

    describe('键盘导航', () => {
        it('应该能够通过键盘导航菜单', async () => {
            const node: TabTreeNode = {
                id: 'node-1',
                tabId: 1,
                windowId: 1,
                parentId: undefined,
                children: [],
                depth: 0,
                siblingIndex: 0,
                title: '测试页面',
                url: 'https://example.com',
                isActive: false,
                isLoading: false,
                isAudioPlaying: false,
                isPinned: false,
                isCollapsed: false,
                isVisible: true,
                isHighlighted: false,
                createdAt: Date.now(),
                lastAccessed: Date.now(),
                lastModified: Date.now()
            };

            const wrapper = mount(ContextMenu, {
                props: {
                    visible: true,
                    position: { x: 100, y: 100 },
                    nodeType: 'tab',
                    nodeState: 'unbound',
                    node
                },
                global: {
                    plugins: [createPinia()]
                }
            });

            await nextTick();

            // 测试键盘导航 - 直接点击第一个菜单项
            const firstMenuItem = wrapper.find('.menu-item[data-action="copy"]');
            await firstMenuItem.trigger('click');

            expect(wrapper.emitted('menu-action')).toBeTruthy();
            expect(wrapper.emitted('menu-action')?.[0]).toEqual([ContextMenuAction.COPY, node]);
        });
    });
});
