/**
 * 存储模式相关类型定义
 */

import type { SerializedFolder } from './folders';

/**
 * Chrome Storage存储结构
 */
export interface FolderStorageSchema {
  'folder-hierarchy': {
    folders: SerializedFolder[];
    nodeBindings: Record<string, string>;
    metadata: StorageMetadata;
  };
}

/**
 * 存储版本信息
 */
export interface StorageVersion {
  major: number;
  minor: number;
  patch: number;
  build: number;
  timestamp: number;
}

/**
 * 数据迁移配置
 */
export interface DataMigration {
  fromVersion: string;
  toVersion: string;
  migrationSteps: string[];
  rollbackSupported: boolean;
  estimatedDuration: number;
}

/**
 * 存储元数据
 */
export interface StorageMetadata {
  version: string;
  lastSaved: number;
  folderCount: number;
  nodeBindingCount?: number;
  totalSize?: number;
  compressionRatio?: number;
  checksum?: string;
}

/**
 * 增量更新信息
 */
export interface IncrementalUpdate {
  type: 'incremental' | 'full';
  changedFolders: string[];
  changedBindings: string[];
  timestamp: number;
}

/**
 * 存储配置
 */
export interface StorageConfig {
  maxSize: number;
  compressionEnabled: boolean;
  backupEnabled: boolean;
  autoSaveInterval: number;
  versionCheckInterval: number;
}

/**
 * 存储错误信息
 */
export interface StorageError {
  code: string;
  message: string;
  timestamp: number;
  recoverable: boolean;
  context?: Record<string, any>;
}
