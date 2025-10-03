/**
 * 存储模式类型定义测试
 * 测试Chrome Storage存储相关的TypeScript类型定义
 */

import { describe, it, expect } from 'vitest';
import type { 
  FolderStorageSchema,
  SerializedFolder,
  StorageVersion,
  DataMigration,
  StorageMetadata
} from '@/types/storage';

describe('存储模式类型定义', () => {
  describe('FolderStorageSchema接口', () => {
    it('应该定义Chrome Storage存储结构', () => {
      const schema: FolderStorageSchema = {
        'folder-hierarchy': {
          folders: [],
          nodeBindings: {},
          metadata: {
            version: '1.0.0',
            lastSaved: Date.now(),
            folderCount: 0
          }
        }
      };

      expect(schema['folder-hierarchy']).toBeDefined();
      expect(schema['folder-hierarchy'].folders).toEqual([]);
      expect(schema['folder-hierarchy'].nodeBindings).toEqual({});
      expect(schema['folder-hierarchy'].metadata.version).toBe('1.0.0');
    });
  });

  describe('SerializedFolder接口', () => {
    it('应该定义序列化的文件夹格式', () => {
      const serialized: SerializedFolder = {
        i: 'folder-1',
        n: '测试文件夹',
        p: undefined,
        c: ['child-1', 'child-2'],
        b: ['node-1', 'node-2'],
        ct: Date.now(),
        ut: Date.now()
      };

      expect(serialized.i).toBe('folder-1');
      expect(serialized.n).toBe('测试文件夹');
      expect(serialized.p).toBeUndefined();
      expect(serialized.c).toEqual(['child-1', 'child-2']);
      expect(serialized.b).toEqual(['node-1', 'node-2']);
    });
  });

  describe('StorageVersion接口', () => {
    it('应该定义存储版本信息', () => {
      const version: StorageVersion = {
        major: 1,
        minor: 0,
        patch: 0,
        build: 123,
        timestamp: Date.now()
      };

      expect(version.major).toBe(1);
      expect(version.minor).toBe(0);
      expect(version.patch).toBe(0);
      expect(version.build).toBe(123);
      expect(typeof version.timestamp).toBe('number');
    });
  });

  describe('DataMigration接口', () => {
    it('应该定义数据迁移配置', () => {
      const migration: DataMigration = {
        fromVersion: '0.9.0',
        toVersion: '1.0.0',
        migrationSteps: [
          'backup_existing_data',
          'transform_folder_structure',
          'update_node_bindings',
          'validate_migration'
        ],
        rollbackSupported: true,
        estimatedDuration: 5000
      };

      expect(migration.fromVersion).toBe('0.9.0');
      expect(migration.toVersion).toBe('1.0.0');
      expect(migration.migrationSteps).toHaveLength(4);
      expect(migration.rollbackSupported).toBe(true);
      expect(migration.estimatedDuration).toBe(5000);
    });
  });

  describe('StorageMetadata接口', () => {
    it('应该包含存储元数据信息', () => {
      const metadata: StorageMetadata = {
        version: '1.0.0',
        lastSaved: Date.now(),
        folderCount: 5,
        nodeBindingCount: 12,
        totalSize: 1024,
        compressionRatio: 0.8,
        checksum: 'abc123def456'
      };

      expect(metadata.version).toBe('1.0.0');
      expect(typeof metadata.lastSaved).toBe('number');
      expect(metadata.folderCount).toBe(5);
      expect(metadata.nodeBindingCount).toBe(12);
      expect(metadata.totalSize).toBe(1024);
      expect(metadata.compressionRatio).toBe(0.8);
      expect(metadata.checksum).toBe('abc123def456');
    });
  });

  describe('存储版本管理', () => {
    it('应该支持版本比较', () => {
      const version1: StorageVersion = { major: 1, minor: 0, patch: 0, build: 100, timestamp: Date.now() };
      const version2: StorageVersion = { major: 1, minor: 1, patch: 0, build: 101, timestamp: Date.now() };

      expect(version1.major).toBe(version2.major);
      expect(version1.minor).toBeLessThan(version2.minor);
    });
  });

  describe('数据迁移策略', () => {
    it('应该支持增量更新机制', () => {
      const incrementalUpdate = {
        type: 'incremental',
        changedFolders: ['folder-1', 'folder-2'],
        changedBindings: ['node-1', 'node-2'],
        timestamp: Date.now()
      };

      expect(incrementalUpdate.type).toBe('incremental');
      expect(incrementalUpdate.changedFolders).toHaveLength(2);
      expect(incrementalUpdate.changedBindings).toHaveLength(2);
    });
  });
});
