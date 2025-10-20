/**
 * 父子关系持久化 Store
 * 
 * 职责：
 * - 管理标签页父子关系的持久化存储
 * - 解决 Chrome openerTabId 可能丢失的问题
 * - 提供父子关系的保存、加载和清理功能
 */

import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useParentChildPersistenceStore = defineStore('parentChildPersistence', () => {
    // ==================== State ====================

    /**
     * 父子关系映射 (childId -> parentId)
     */
    const parentChildMap = ref<Map<string, string>>(new Map());

    /**
     * 存储键名
     */
    const STORAGE_KEY = 'parentChildMap';

    // ==================== Actions ====================

    /**
     * 从 localStorage 加载父子关系映射
     */
    async function loadParentChildMap(): Promise<void> {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const data = JSON.parse(saved);
                parentChildMap.value = new Map(Object.entries(data));
                console.log('📂 从本地加载父子关系映射:', parentChildMap.value.size, '条记录');
            }
        } catch (error) {
            console.error('加载父子关系映射失败:', error);
        }
    }

    /**
     * 保存父子关系映射到 localStorage
     */
    async function saveParentChildMap(): Promise<void> {
        try {
            const data = Object.fromEntries(parentChildMap.value);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (error) {
            console.error('保存父子关系映射失败:', error);
        }
    }

    /**
     * 获取标签页的父节点ID
     * 优先使用持久化的关系，如果没有则使用 openerTabId
     */
    function getParentId(tabId: number, openerTabId?: number): number | undefined {
        const tabIdStr = String(tabId);

        // 优先使用持久化的父子关系
        if (parentChildMap.value.has(tabIdStr)) {
            const parentId = parentChildMap.value.get(tabIdStr);
            console.log(`✅ 使用持久化的父节点: ${tabId} -> ${parentId}`);
            return parentId ? Number(parentId) : undefined;
        }

        // 如果没有持久化关系，使用 openerTabId
        if (openerTabId !== undefined) {
            // 保存到持久化映射
            parentChildMap.value.set(tabIdStr, String(openerTabId));
            saveParentChildMap();
            console.log(`💾 保存父子关系: ${tabId} -> ${openerTabId}`);
            return openerTabId;
        }

        return undefined;
    }

    /**
     * 设置父子关系
     */
    function setParentChild(childId: number, parentId: number): void {
        const childIdStr = String(childId);
        const parentIdStr = String(parentId);

        parentChildMap.value.set(childIdStr, parentIdStr);
        saveParentChildMap();
        console.log(`💾 设置父子关系: ${childId} -> ${parentId}`);
    }

    /**
     * 移除父子关系
     */
    function removeParentChild(childId: number): void {
        const childIdStr = String(childId);

        if (parentChildMap.value.has(childIdStr)) {
            parentChildMap.value.delete(childIdStr);
            saveParentChildMap();
            console.log(`🗑️ 移除父子关系: ${childId}`);
        }
    }

    /**
     * 实时保存父子关系（在标签页创建时立即保存）
     */
    function saveParentChildImmediately(childId: number, parentId: number): void {
        const childIdStr = String(childId);
        const parentIdStr = String(parentId);

        parentChildMap.value.set(childIdStr, parentIdStr);
        saveParentChildMap();
        console.log(`💾 实时保存父子关系: ${childId} -> ${parentId}`);
    }

    /**
     * 清除所有父子关系
     */
    function clearAllParentChild(): void {
        parentChildMap.value.clear();
        saveParentChildMap();
        console.log('🗑️ 清除所有父子关系');
    }

    /**
     * 获取所有父子关系
     */
    function getAllParentChild(): Map<string, string> {
        return new Map(parentChildMap.value);
    }

    /**
     * 检查是否存在父子关系
     */
    function hasParentChild(childId: number): boolean {
        const childIdStr = String(childId);
        return parentChildMap.value.has(childIdStr);
    }

    /**
     * 获取子节点的父节点ID
     */
    function getParentIdByChildId(childId: number): number | undefined {
        const childIdStr = String(childId);
        const parentIdStr = parentChildMap.value.get(childIdStr);
        return parentIdStr ? Number(parentIdStr) : undefined;
    }

    // ==================== Return ====================

    return {
        // State
        parentChildMap,

        // Actions
        loadParentChildMap,
        saveParentChildMap,
        getParentId,
        setParentChild,
        removeParentChild,
        saveParentChildImmediately,
        clearAllParentChild,
        getAllParentChild,
        hasParentChild,
        getParentIdByChildId,
    };
});
