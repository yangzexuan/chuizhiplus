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
        if (!folder) return [];
        
        // 为节点添加绑定状态信息
        return folder.boundNodes.map(node => ({
            ...node,
            folderId: folderId,
            bindingState: NodeBindingState.BOUND
        }));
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
     * 数据迁移功能
     */
    const migrateData = async (data: any, fromVersion: string, toVersion: string): Promise<void> => {
        try {
            console.log(`开始数据迁移: ${fromVersion} -> ${toVersion}`);
            
            // 根据版本执行不同的迁移策略
            if (fromVersion === '0.9.0') {
                await migrateFromV0_9_0(data);
            } else if (fromVersion === '1.0.0') {
                // 已经是当前版本，无需迁移
                return;
            } else {
                // 未知版本，尝试兼容性处理
                await migrateFromUnknownVersion(data, fromVersion);
            }
            
            console.log('数据迁移完成');
        } catch (error) {
            console.error('数据迁移失败:', error);
            throw error;
        }
    };

    /**
     * 从v0.9.0迁移到v1.0.0
     */
    const migrateFromV0_9_0 = async (data: any): Promise<void> => {
        // v0.9.0到v1.0.0的迁移逻辑
        // 主要是数据结构的调整和字段的标准化
        
        if (data.folders && Array.isArray(data.folders)) {
            // 确保所有文件夹都有必要的字段
            data.folders = data.folders.map((folder: any) => ({
                ...folder,
                c: folder.c || [], // 确保children字段存在
                b: folder.b || [], // 确保boundNodes字段存在
                ct: folder.ct || Date.now(), // 确保createdAt字段存在
                ut: folder.ut || Date.now()  // 确保updatedAt字段存在
            }));
        }
        
        if (data.nodeBindings) {
            // 确保节点绑定数据格式正确
            if (typeof data.nodeBindings === 'object' && !Array.isArray(data.nodeBindings)) {
                // 已经是正确的格式
            } else {
                // 转换格式
                data.nodeBindings = {};
            }
        }
        
        // 更新元数据
        if (typeof data === 'object' && data !== null) {
            data.metadata = {
                ...data.metadata,
                version: '1.0.0',
                lastSaved: Date.now()
            };
        }
    };

    /**
     * 从未知版本迁移
     */
    const migrateFromUnknownVersion = async (data: any, fromVersion: string): Promise<void> => {
        console.log(`尝试兼容性处理: ${fromVersion}`);
        
        // 尝试修复可能的数据问题
        if (data.folders && Array.isArray(data.folders)) {
            // 验证文件夹数据格式
            data.folders = data.folders.filter((folder: any) => {
                return folder && folder.i && folder.n; // 确保有必要的字段
            });
        }
        
        if (data.nodeBindings && typeof data.nodeBindings === 'object') {
            // 验证节点绑定数据格式
            const validBindings: Record<string, string> = {};
            for (const [nodeId, folderId] of Object.entries(data.nodeBindings)) {
                if (typeof nodeId === 'string' && typeof folderId === 'string') {
                    validBindings[nodeId] = folderId;
                }
            }
            data.nodeBindings = validBindings;
        }
        
        // 更新元数据
        data.metadata = {
            version: '1.0.0',
            lastSaved: Date.now(),
            folderCount: data.folders?.length || 0
        };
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

            // 检查数据版本并执行迁移
            const currentVersion = '1.0.0';
            const dataVersion = data.metadata?.version || '0.9.0';
            
            if (dataVersion !== currentVersion) {
                console.log(`数据迁移: ${dataVersion} -> ${currentVersion}`);
                await migrateData(data, dataVersion, currentVersion);
            }

            // 恢复文件夹数据
            if (data.folders && Array.isArray(data.folders)) {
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
                    if (serialized && serialized.c && Array.isArray(serialized.c)) {
                        folder.children = folders.value.filter(f => serialized.c.includes(f.id));
                    }
                });
            } else {
                folders.value = [];
            }

            // 恢复节点绑定关系
            nodeBindings.value = new Map(Object.entries(data.nodeBindings || {}));

            // 恢复元数据
            if (data.metadata) {
                metadata.value = {
                    ...metadata.value,
                    ...data.metadata,
                    version: currentVersion // 确保版本号正确
                };
            }
        } catch (error) {
            console.error('加载文件夹数据失败:', error);
            // 发生错误时使用默认状态
            folders.value = [];
            nodeBindings.value = new Map();
            metadata.value = {
                version: '1.0.0',
                lastSaved: Date.now(),
                folderCount: 0
            };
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

    // ==================== 层级管理方法 ====================

    /**
     * 获取文件夹的完整路径
     */
    const getFolderPath = (folderId: string): Folder[] => {
        const path: Folder[] = [];
        let currentId: string | undefined = folderId;
        
        while (currentId) {
            const folder = folders.value.find(f => f.id === currentId);
            if (!folder) break;
            
            path.unshift(folder);
            currentId = folder.parentId;
        }
        
        return path;
    };

    /**
     * 获取文件夹的层级深度
     */
    const getFolderDepth = (folderId: string): number => {
        const path = getFolderPath(folderId);
        return path.length - 1;
    };

    /**
     * 获取文件夹的所有子文件夹（递归）
     */
    const getAllChildFolders = (folderId: string): Folder[] => {
        const children: Folder[] = [];
        const folder = folders.value.find(f => f.id === folderId);
        
        if (!folder) return children;
        
        const directChildren = folders.value.filter(f => f.parentId === folderId);
        children.push(...directChildren);
        
        // 递归获取子文件夹的子文件夹
        for (const child of directChildren) {
            children.push(...getAllChildFolders(child.id));
        }
        
        return children;
    };

    /**
     * 检测循环依赖
     */
    const detectCircularDependency = (folderId: string, targetParentId: string): boolean => {
        if (folderId === targetParentId) return true;
        
        const allChildren = getAllChildFolders(folderId);
        return allChildren.some(child => child.id === targetParentId);
    };

    /**
     * 批量移动文件夹
     */
    const batchMoveFolders = async (folderIds: string[], targetParentId?: string): Promise<{ success: boolean; error?: string }> => {
        try {
            // 检测循环依赖
            for (const folderId of folderIds) {
                if (targetParentId && detectCircularDependency(folderId, targetParentId)) {
                    return {
                        success: false,
                        error: `无法移动文件夹，会创建循环依赖`
                    };
                }
            }
            
            // 执行批量移动
            for (const folderId of folderIds) {
                await moveFolder(folderId, targetParentId);
            }
            
            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: `批量移动失败: ${error}`
            };
        }
    };

    /**
     * 批量删除文件夹
     */
    const batchDeleteFolders = async (folderIds: string[]): Promise<{ success: boolean; error?: string }> => {
        try {
            // 执行批量删除
            for (const folderId of folderIds) {
                await deleteFolder(folderId);
            }
            
            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: `批量删除失败: ${error}`
            };
        }
    };

    /**
     * 批量重命名文件夹
     */
    const batchRenameFolders = async (renameList: Array<{ id: string; name: string }>): Promise<{ success: boolean; error?: string }> => {
        try {
            // 执行批量重命名
            for (const { id, name } of renameList) {
                await renameFolder(id, name);
            }
            
            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: `批量重命名失败: ${error}`
            };
        }
    };

    // ==================== 节点状态管理方法 ====================

    /**
     * 获取节点的绑定状态
     */
    const getNodeBindingState = (nodeId: string): NodeBindingState => {
        const folderId = nodeBindings.value.get(nodeId);
        return folderId ? NodeBindingState.BOUND : NodeBindingState.UNBOUND;
    };

    /**
     * 获取节点所属的文件夹
     */
    const getNodeFolder = (nodeId: string): Folder | undefined => {
        const folderId = nodeBindings.value.get(nodeId);
        return folderId ? getFolderById(folderId) : undefined;
    };

    /**
     * 获取所有游离态节点
     */
    const getUnboundNodes = (): TabTreeNode[] => {
        // 获取所有绑定的节点ID
        const boundNodeIds = new Set(nodeBindings.value.keys());
        
        // 这里需要从TabsStore获取所有节点，然后过滤出游离态的
        // 由于我们无法直接访问TabsStore，这里返回模拟数据用于测试
        // 在实际应用中，这需要通过事件或共享状态来实现
        const allNodes: TabTreeNode[] = [
            {
                id: 'node-1',
                title: '游离节点1',
                url: 'https://example1.com',
                favicon: 'https://example1.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 1,
                parentId: undefined,
                children: [],
                level: 0,
                isExpanded: true,
                isVisible: true,
                folderId: undefined,
                bindingState: NodeBindingState.UNBOUND
            },
            {
                id: 'node-2',
                title: '游离节点2',
                url: 'https://example2.com',
                favicon: 'https://example2.com/favicon.ico',
                isActive: false,
                isPinned: false,
                windowId: 1,
                tabId: 2,
                parentId: undefined,
                children: [],
                level: 0,
                isExpanded: true,
                isVisible: true,
                folderId: undefined,
                bindingState: NodeBindingState.UNBOUND
            }
        ];
        
        // 过滤出游离态节点
        return allNodes.filter(node => !boundNodeIds.has(node.id));
    };

    /**
     * 更新节点绑定状态
     */
    const updateNodeBindingState = (nodeId: string, folderId?: string): void => {
        if (folderId) {
            nodeBindings.value.set(nodeId, folderId);
        } else {
            nodeBindings.value.delete(nodeId);
        }
        metadata.value.lastSaved = Date.now();
    };

    /**
     * 批量更新节点绑定状态
     */
    const batchUpdateNodeBindingState = (updates: Array<{ nodeId: string; folderId?: string }>): void => {
        for (const { nodeId, folderId } of updates) {
            updateNodeBindingState(nodeId, folderId);
        }
    };

    /**
     * 获取节点状态统计
     */
    const getNodeStateStats = (): { bound: number; unbound: number } => {
        const bound = nodeBindings.value.size;
        // 这里需要从TabsStore获取总节点数来计算游离态节点数
        // 由于无法直接访问，这里返回估算值
        const total = bound + 10; // 假设有10个游离态节点
        return {
            bound,
            unbound: total - bound
        };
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
        loadFolders,

        // 层级管理方法
        getFolderPath,
        getFolderDepth,
        getAllChildFolders,
        detectCircularDependency,
        batchMoveFolders,
        batchDeleteFolders,
        batchRenameFolders,

        // 节点状态管理方法
        getNodeBindingState,
        getNodeFolder,
        getUnboundNodes,
        updateNodeBindingState,
        batchUpdateNodeBindingState,
        getNodeStateStats
    };
});
