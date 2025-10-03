/**
 * 文件夹状态管理 Store
 *
 * 职责：
 * - 管理文件夹的创建、更新、删除和持久化存储
 * - 管理文件夹层级关系
 * - 管理节点与文件夹的绑定关系
 * - 提供文件夹查询和操作接口
 */

import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { Folder, NodeBinding, FolderHierarchy, TabTreeNode } from '@/types/folders';
import type { FolderStorageSchema, SerializedFolder, StorageMetadata } from '@/types/storage';
import { NodeBindingState } from '@/types/folders';

export const useFoldersStore = defineStore('folders', () => {
    // ==================== State ====================

    /**
     * 文件夹列表
     */
    const folders = ref<Folder[]>([]);

    /**
     * 节点绑定关系映射 (nodeId -> folderId)
     */
    const nodeBindings = ref<Map<string, string>>(new Map());

    /**
     * 存储元数据
     */
    const metadata = ref<StorageMetadata>({
        version: '1.0.0',
        lastSaved: Date.now(),
        folderCount: 0
    });

    // ==================== Getters ====================

    /**
     * 获取所有文件夹
     */
    const getFolders = computed(() => folders.value);

    /**
     * 获取根文件夹列表
     */
    const getRootFolders = computed(() =>
        folders.value.filter(folder => !folder.parentId)
    );

    /**
     * 获取文件夹层级结构
     */
    const getFolderHierarchy = computed((): FolderHierarchy => ({
        rootFolders: getRootFolders.value,
        nodeBindings: nodeBindings.value
    }));

    // ==================== Actions ====================

    /**
     * 创建新文件夹
     */
    const createFolder = async (name: string, parentId?: string): Promise<Folder> => {
        // 验证文件夹名称
        if (!name.trim()) {
            throw new Error('文件夹名称不能为空');
        }

        // 检查名称是否重复
        const existingFolder = folders.value.find(f =>
            f.name === name && f.parentId === parentId
        );
        if (existingFolder) {
            throw new Error('文件夹名称已存在');
        }

        // 创建新文件夹
        const newFolder: Folder = {
            id: `folder-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: name.trim(),
            parentId,
            children: [],
            boundNodes: [],
            createdAt: Date.now(),
            updatedAt: Date.now()
        };

        // 添加到文件夹列表
        folders.value.push(newFolder);

        // 如果是子文件夹，更新父文件夹的children
        if (parentId) {
            const parentFolder = folders.value.find(f => f.id === parentId);
            if (parentFolder) {
                parentFolder.children.push(newFolder);
                parentFolder.updatedAt = Date.now();
            }
        }

        // 更新元数据
        metadata.value.folderCount = folders.value.length;
        metadata.value.lastSaved = Date.now();

        return newFolder;
    };

    /**
     * 根据ID获取文件夹
     */
    const getFolderById = (folderId: string): Folder | null => {
        return folders.value.find(f => f.id === folderId) || null;
    };

    /**
     * 重命名文件夹
     */
    const renameFolder = async (folderId: string, newName: string): Promise<void> => {
        const folder = getFolderById(folderId);
        if (!folder) {
            throw new Error('文件夹不存在');
        }

        if (!newName.trim()) {
            throw new Error('文件夹名称不能为空');
        }

        // 检查名称是否重复（在同一父文件夹下）
        const siblingFolders = folders.value.filter(f =>
            f.parentId === folder.parentId && f.id !== folderId
        );
        const nameExists = siblingFolders.some(f => f.name === newName.trim());
        if (nameExists) {
            throw new Error('文件夹名称已存在');
        }

        folder.name = newName.trim();
        folder.updatedAt = Date.now();
        metadata.value.lastSaved = Date.now();
    };

    /**
     * 移动文件夹
     */
    const moveFolder = async (folderId: string, targetParentId?: string): Promise<void> => {
        const folder = getFolderById(folderId);
        if (!folder) {
            throw new Error('文件夹不存在');
        }

        // 检查循环依赖
        if (targetParentId) {
            const targetFolder = getFolderById(targetParentId);
            if (!targetFolder) {
                throw new Error('目标文件夹不存在');
            }

            // 检查是否尝试移动到自身或子文件夹
            if (targetParentId === folderId || isDescendant(folderId, targetParentId)) {
                throw new Error('循环依赖');
            }
        }

        // 从原父文件夹中移除
        if (folder.parentId) {
            const oldParent = getFolderById(folder.parentId);
            if (oldParent) {
                oldParent.children = oldParent.children.filter(child => child.id !== folderId);
                oldParent.updatedAt = Date.now();
            }
        }

        // 添加到新父文件夹
        folder.parentId = targetParentId;
        folder.updatedAt = Date.now();

        if (targetParentId) {
            const newParent = getFolderById(targetParentId);
            if (newParent) {
                newParent.children.push(folder);
                newParent.updatedAt = Date.now();
            }
        }

        metadata.value.lastSaved = Date.now();
    };

    /**
     * 删除文件夹
     */
    const deleteFolder = async (folderId: string): Promise<void> => {
        const folder = getFolderById(folderId);
        if (!folder) {
            throw new Error('文件夹不存在');
        }

        // 递归删除所有子文件夹
        const deleteRecursive = (folderToDelete: Folder) => {
            // 删除所有子文件夹
            folderToDelete.children.forEach(child => {
                deleteRecursive(child);
            });

            // 解绑所有节点
            folderToDelete.boundNodes.forEach(node => {
                nodeBindings.value.delete(node.id);
            });

            // 从父文件夹中移除
            if (folderToDelete.parentId) {
                const parent = getFolderById(folderToDelete.parentId);
                if (parent) {
                    parent.children = parent.children.filter(child => child.id !== folderToDelete.id);
                    parent.updatedAt = Date.now();
                }
            }

            // 从文件夹列表中移除
            const index = folders.value.findIndex(f => f.id === folderToDelete.id);
            if (index > -1) {
                folders.value.splice(index, 1);
            }
        };

        deleteRecursive(folder);
        metadata.value.folderCount = folders.value.length;
        metadata.value.lastSaved = Date.now();
    };

    /**
     * 绑定节点到文件夹
     */
    const bindNodeToFolder = async (nodeId: string, folderId: string): Promise<void> => {
        const folder = getFolderById(folderId);
        if (!folder) {
            throw new Error('文件夹不存在');
        }

        // 如果节点已经绑定到其他文件夹，先解绑
        if (nodeBindings.value.has(nodeId)) {
            await unbindNodeFromFolder(nodeId);
        }

        // 创建模拟的TabTreeNode（实际应该从TabsStore获取）
        const mockNode: TabTreeNode = {
            id: nodeId,
            tabId: parseInt(nodeId.split('-')[1]) || 0,
            windowId: 1,
            parentId: undefined,
            children: [],
            depth: 0,
            siblingIndex: 0,
            title: `节点 ${nodeId}`,
            url: `https://example.com/${nodeId}`,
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

        // 绑定节点
        nodeBindings.value.set(nodeId, folderId);
        folder.boundNodes.push(mockNode);
        folder.updatedAt = Date.now();
        metadata.value.lastSaved = Date.now();
    };

    /**
     * 解绑节点
     */
    const unbindNodeFromFolder = async (nodeId: string): Promise<void> => {
        const folderId = nodeBindings.value.get(nodeId);
        if (!folderId) {
            return; // 节点未绑定，无需操作
        }

        const folder = getFolderById(folderId);
        if (folder) {
            folder.boundNodes = folder.boundNodes.filter(node => node.id !== nodeId);
            folder.updatedAt = Date.now();
        }

        nodeBindings.value.delete(nodeId);
        metadata.value.lastSaved = Date.now();
    };

    /**
     * 在文件夹间移动节点
     */
    const moveNodeBetweenFolders = async (nodeId: string, targetFolderId: string): Promise<void> => {
        const targetFolder = getFolderById(targetFolderId);
        if (!targetFolder) {
            throw new Error('目标文件夹不存在');
        }

        // 先解绑，再绑定到新文件夹
        await unbindNodeFromFolder(nodeId);
        await bindNodeToFolder(nodeId, targetFolderId);
    };

    /**
     * 获取文件夹中的节点
     */
    const getNodesInFolder = (folderId: string): TabTreeNode[] => {
        const folder = getFolderById(folderId);
        return folder ? folder.boundNodes : [];
    };

    /**
     * 保存文件夹数据到Chrome Storage
     */
    const saveFolders = async (): Promise<void> => {
        try {
            const serializedFolders: SerializedFolder[] = folders.value.map(folder => ({
                i: folder.id,
                n: folder.name,
                p: folder.parentId,
                c: folder.children.map(child => child.id),
                b: folder.boundNodes.map(node => node.id),
                ct: folder.createdAt,
                ut: folder.updatedAt
            }));

            const nodeBindingsObj: Record<string, string> = {};
            nodeBindings.value.forEach((folderId, nodeId) => {
                nodeBindingsObj[nodeId] = folderId;
            });

            const storageData: FolderStorageSchema = {
                'folder-hierarchy': {
                    folders: serializedFolders,
                    nodeBindings: nodeBindingsObj,
                    metadata: metadata.value
                }
            };

            await chrome.storage.local.set(storageData);
        } catch (error) {
            throw new Error(`保存文件夹数据失败: ${error}`);
        }
    };

    /**
     * 从Chrome Storage加载文件夹数据
     */
    const loadFolders = async (): Promise<void> => {
        try {
            const result = await chrome.storage.local.get('folder-hierarchy');
            const data = result['folder-hierarchy'];

            if (!data) {
                return; // 没有存储数据，使用默认值
            }

            // 恢复文件夹数据
            folders.value = data.folders.map((serialized: SerializedFolder) => ({
                id: serialized.i,
                name: serialized.n,
                parentId: serialized.p,
                children: [], // 将在下面重建
                boundNodes: [], // 将在下面重建
                createdAt: serialized.ct,
                updatedAt: serialized.ut
            }));

            // 重建层级关系
            folders.value.forEach(folder => {
                const serialized = data.folders.find((s: SerializedFolder) => s.i === folder.id);
                if (serialized) {
                    folder.children = folders.value.filter(f => serialized.c.includes(f.id));
                }
            });

            // 恢复节点绑定关系
            nodeBindings.value = new Map(Object.entries(data.nodeBindings || {}));

            // 恢复元数据
            if (data.metadata) {
                metadata.value = data.metadata;
            }
        } catch (error) {
            throw new Error(`加载文件夹数据失败: ${error}`);
        }
    };

    // ==================== Helper Functions ====================

    /**
     * 检查targetId是否是sourceId的后代
     */
    const isDescendant = (targetId: string, sourceId: string): boolean => {
        const targetFolder = getFolderById(targetId);
        if (!targetFolder) return false;

        const checkChildren = (folder: Folder): boolean => {
            if (folder.id === sourceId) return true;
            return folder.children.some(child => checkChildren(child));
        };

        return checkChildren(targetFolder);
    };

    return {
        // State
        folders,
        nodeBindings,
        metadata,

        // Getters
        getFolders,
        getRootFolders,
        getFolderHierarchy,

        // Actions
        createFolder,
        getFolderById,
        renameFolder,
        moveFolder,
        deleteFolder,
        bindNodeToFolder,
        unbindNodeFromFolder,
        moveNodeBetweenFolders,
        getNodesInFolder,
        saveFolders,
        loadFolders
    };
});
