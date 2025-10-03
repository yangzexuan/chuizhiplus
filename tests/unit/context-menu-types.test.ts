/**
 * 右键菜单类型定义测试
 * 测试右键菜单相关的TypeScript类型定义
 */

import { describe, it, expect } from 'vitest';
import type { 
  ContextMenuProps,
  ContextMenuConfig,
  MenuOption,
  MenuActionHandler
} from '@/types/context-menu';
import { 
  ContextMenuAction,
  NodeBindingState
} from '@/types/folders';

describe('右键菜单类型定义', () => {
  describe('ContextMenuConfig接口', () => {
    it('应该包含菜单配置信息', () => {
      const config: ContextMenuConfig = {
        nodeType: 'tab',
        nodeState: 'bound',
        availableActions: [ContextMenuAction.COPY_LINK, ContextMenuAction.MOVE_TO],
        position: { x: 100, y: 200 },
        theme: 'light'
      };

      expect(config.nodeType).toBe('tab');
      expect(config.nodeState).toBe('bound');
      expect(config.availableActions).toHaveLength(2);
      expect(config.position).toEqual({ x: 100, y: 200 });
      expect(config.theme).toBe('light');
    });
  });

  describe('MenuOption接口', () => {
    it('应该包含菜单选项信息', () => {
      const option: MenuOption = {
        id: 'copy-link',
        label: '复制链接',
        icon: 'link',
        action: ContextMenuAction.COPY_LINK,
        enabled: true,
        visible: true,
        separator: false
      };

      expect(option.id).toBe('copy-link');
      expect(option.label).toBe('复制链接');
      expect(option.icon).toBe('link');
      expect(option.action).toBe(ContextMenuAction.COPY_LINK);
      expect(option.enabled).toBe(true);
      expect(option.visible).toBe(true);
      expect(option.separator).toBe(false);
    });
  });

  describe('MenuActionHandler接口', () => {
    it('应该定义菜单操作处理函数', () => {
      const handler: MenuActionHandler = (action: ContextMenuAction, node: any) => {
        console.log(`执行操作: ${action}`, node);
      };

      expect(typeof handler).toBe('function');
    });
  });

  describe('ContextMenuProps接口扩展', () => {
    it('应该支持菜单配置', () => {
      const props: ContextMenuProps = {
        visible: true,
        position: { x: 100, y: 200 },
        nodeType: 'tab',
        nodeState: 'bound',
        node: {} as any,
        config: {
          nodeType: 'tab',
          nodeState: 'bound',
          availableActions: [ContextMenuAction.COPY_LINK],
          position: { x: 100, y: 200 },
          theme: 'light'
        }
      };

      expect(props.visible).toBe(true);
      expect(props.config).toBeDefined();
      expect(props.config?.nodeType).toBe('tab');
    });
  });

  describe('菜单选项配置', () => {
    it('应该支持游离态节点菜单选项', () => {
      const unboundOptions: MenuOption[] = [
        {
          id: 'copy',
          label: '复制',
          icon: 'copy',
          action: ContextMenuAction.COPY,
          enabled: true,
          visible: true,
          separator: false
        },
        {
          id: 'copy-link',
          label: '复制链接',
          icon: 'link',
          action: ContextMenuAction.COPY_LINK,
          enabled: true,
          visible: true,
          separator: false
        },
        {
          id: 'pin-to',
          label: '固定到',
          icon: 'pin',
          action: ContextMenuAction.PIN_TO,
          enabled: true,
          visible: true,
          separator: false
        }
      ];

      expect(unboundOptions).toHaveLength(3);
      expect(unboundOptions[0].action).toBe(ContextMenuAction.COPY);
      expect(unboundOptions[1].action).toBe(ContextMenuAction.COPY_LINK);
      expect(unboundOptions[2].action).toBe(ContextMenuAction.PIN_TO);
    });

    it('应该支持绑定态节点菜单选项', () => {
      const boundOptions: MenuOption[] = [
        {
          id: 'open-new-tab',
          label: '新标签页打开',
          icon: 'external-link',
          action: ContextMenuAction.OPEN_NEW_TAB,
          enabled: true,
          visible: true,
          separator: false
        },
        {
          id: 'copy-link',
          label: '复制链接',
          icon: 'link',
          action: ContextMenuAction.COPY_LINK,
          enabled: true,
          visible: true,
          separator: false
        },
        {
          id: 'move-to',
          label: '移动到',
          icon: 'move',
          action: ContextMenuAction.MOVE_TO,
          enabled: true,
          visible: true,
          separator: false
        },
        {
          id: 'rename',
          label: '改名',
          icon: 'edit',
          action: ContextMenuAction.RENAME,
          enabled: true,
          visible: true,
          separator: false
        }
      ];

      expect(boundOptions).toHaveLength(4);
      expect(boundOptions[0].action).toBe(ContextMenuAction.OPEN_NEW_TAB);
      expect(boundOptions[1].action).toBe(ContextMenuAction.COPY_LINK);
      expect(boundOptions[2].action).toBe(ContextMenuAction.MOVE_TO);
      expect(boundOptions[3].action).toBe(ContextMenuAction.RENAME);
    });
  });
});
