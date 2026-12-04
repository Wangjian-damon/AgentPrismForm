import { type ProfileVaultProvider, type ProfileVaultSnapshot } from '../providers';
import type { CognitiveWorkbenchState } from './transport';
/**
 * 端侧资料袋匹配与授权差量规划器（基于标准 ProfileVaultProvider SPI）：
 * - 生产态严格零预设假人数据：优先读取宿主注入的 `hostProfile` / 自定义 `vaultProvider`，
 *   其次读取浏览器本机用户曾经主动保存过的真实记录；
 * - 仅当演示壳显式开启 `allowDemoSeed` 且无真实数据时，才提供清晰标注的演示种子体验。
 */
export interface VaultMatchItem {
    fieldKey: string;
    canonicalKey: string;
    label: string;
    resolvedValue: string;
    displayValue: string;
    maskedValue: string;
    isPii: boolean;
    selected: boolean;
}
export interface VaultMatchPlan {
    sourceKind: ProfileVaultSnapshot['sourceKind'];
    ownerLabel: string;
    matched: VaultMatchItem[];
    /** 授权所选项后，主表仅剩的差量栏位名称 */
    deltaLabels: string[];
    totalRequired: number;
    alreadySettled: number;
}
/** 仅由演示壳按需显式启用的体验数据（生产内核绝不自动注入） */
export declare const DEMO_VAULT_SNAPSHOT: ProfileVaultSnapshot;
export declare function resolveVaultSnapshot(provider?: ProfileVaultProvider | null, opts?: {
    allowDemoSeed?: boolean;
}): ProfileVaultSnapshot | null;
export declare function clearBrowserVault(provider?: ProfileVaultProvider | null): void;
export declare function matchVaultToState(state: CognitiveWorkbenchState, vault: ProfileVaultSnapshot | null, prevSelection?: Map<string, boolean>): VaultMatchPlan | null;
export declare function saveStateToVaultProvider(state: CognitiveWorkbenchState, provider?: ProfileVaultProvider | null): number;
