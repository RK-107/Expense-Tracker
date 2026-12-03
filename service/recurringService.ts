import { firestore } from "@/config/firebase";
import { ResponseType, WalletType } from "@/types";
import {
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    increment,
    query,
    setDoc,
    Timestamp,
    updateDoc,
    where,
} from "firebase/firestore";
import { createOrUpdateTransaction } from "./transactionService";

export type RecurringFrequency = "daily" | "monthly";

export type RecurringType = {
    id?: string;
    uid: string;
    type: "income" | "expense";
    amount: number;
    category?: string;
    description?: string;
    walletId: string;
    frequency: RecurringFrequency;
    anchorDay: number; // day of month used for monthly rules (31 -> clamped in short months)
    nextRun: Timestamp | Date;
    active: boolean;
    skippedCount?: number;
    lastRunAt?: Timestamp | Date;
    lastStatus?: "created" | "skipped";
    lastMessage?: string;
    created?: Timestamp | Date;
};

// Safety cap so a very old rule can't run thousands of times in one go.
// Anything left over is processed the next time the app opens.
const MAX_OCCURRENCES_PER_RUN = 62;

const toDate = (value: Timestamp | Date): Date =>
    value && typeof (value as Timestamp).toDate === "function"
        ? (value as Timestamp).toDate()
        : new Date(value as any);

const startOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate());

const atNoon = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0);

const formatShort = (d: Date) =>
    d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

// Next occurrence after `current`
export const getNextRunDate = (
    current: Date,
    frequency: RecurringFrequency,
    anchorDay: number
): Date => {
    if (frequency === "daily") {
        const next = new Date(current);
        next.setDate(next.getDate() + 1);
        return next;
    }
    const year = current.getFullYear();
    const nextMonth = current.getMonth() + 1;
    const daysInNextMonth = new Date(year, nextMonth + 1, 0).getDate();
    return new Date(year, nextMonth, Math.min(anchorDay, daysInNextMonth), 12, 0, 0);
};

export const createRecurring = async (data: {
    uid: string;
    type: "income" | "expense";
    amount: number;
    category?: string;
    description?: string;
    walletId: string;
    frequency: RecurringFrequency;
    startDate: Date;
}): Promise<ResponseType> => {
    try {
        if (!data.uid || !data.walletId || !data.amount || data.amount <= 0) {
            return { success: false, msg: "Invalid auto transaction data!" };
        }
        if (data.type === "expense" && !data.category) {
            return { success: false, msg: "Please select a category" };
        }

        const first = atNoon(data.startDate);
        const ref = doc(collection(firestore, "recurring"));

        const rule: Omit<RecurringType, "id"> = {
            uid: data.uid,
            type: data.type,
            amount: data.amount,
            category: data.type === "expense" ? data.category : "",
            description: data.description?.trim() || "",
            walletId: data.walletId,
            frequency: data.frequency,
            anchorDay: first.getDate(),
            nextRun: Timestamp.fromDate(first),
            active: true,
            skippedCount: 0,
            created: Timestamp.now(),
        };

        await setDoc(ref, rule);
        return { success: true, data: { ...rule, id: ref.id } };
    } catch (err: any) {
        return { success: false, msg: err?.message || "Failed to save" };
    }
};

export const deleteRecurring = async (id: string): Promise<ResponseType> => {
    try {
        await deleteDoc(doc(firestore, "recurring", id));
        return { success: true };
    } catch (err: any) {
        return { success: false, msg: err?.message || "Failed to delete" };
    }
};

// Pause / resume. When resuming, occurrences missed during the pause are NOT back-filled.
export const toggleRecurring = async (
    rule: RecurringType,
    active: boolean
): Promise<ResponseType> => {
    try {
        const updates: any = { active };
        if (active) {
            let next = toDate(rule.nextRun);
            const today = startOfDay(new Date());
            let guard = 0;
            while (startOfDay(next) < today && guard < 4000) {
                next = getNextRunDate(next, rule.frequency, rule.anchorDay);
                guard++;
            }
            updates.nextRun = Timestamp.fromDate(next);
        }
        await updateDoc(doc(firestore, "recurring", rule.id as string), updates);
        return { success: true };
    } catch (err: any) {
        return { success: false, msg: err?.message || "Failed to update" };
    }
};

let isProcessing = false;

// Posts every due occurrence of every active rule.
// Expense with not enough balance -> that occurrence is skipped (no transaction is created).
export const processRecurringTransactions = async (
    uid: string
): Promise<{ created: number; skipped: number }> => {
    const summary = { created: 0, skipped: 0 };
    if (!uid || isProcessing) return summary;
    isProcessing = true;

    try {
        const snapshot = await getDocs(
            query(
                collection(firestore, "recurring"),
                where("uid", "==", uid),
                where("active", "==", true)
            )
        );

        const now = new Date();

        for (const ruleDoc of snapshot.docs) {
            const rule = { id: ruleDoc.id, ...ruleDoc.data() } as RecurringType;

            let next = toDate(rule.nextRun);
            let loops = 0;
            let ruleCreated = 0;
            let ruleSkipped = 0;
            let lastMessage = "";
            let lastStatus: "created" | "skipped" | null = null;
            let deactivate = false;

            while (startOfDay(next).getTime() <= now.getTime() && loops < MAX_OCCURRENCES_PER_RUN) {
                const walletSnap = await getDoc(doc(firestore, "wallets", rule.walletId));

                if (!walletSnap.exists()) {
                    deactivate = true;
                    lastStatus = "skipped";
                    lastMessage = "Paused: the wallet no longer exists";
                    break;
                }

                const wallet = walletSnap.data() as WalletType;

                if (rule.type === "expense" && Number(wallet.amount || 0) < Number(rule.amount)) {
                    // Not enough balance -> skip this occurrence
                    ruleSkipped++;
                    lastStatus = "skipped";
                    lastMessage = `Skipped ${formatShort(next)}: not enough balance`;
                } else {
                    const res = await createOrUpdateTransaction({
                        type: rule.type,
                        amount: Number(rule.amount),
                        category: rule.category || "",
                        description: rule.description
                            ? `${rule.description} (auto)`
                            : "Auto transaction",
                        date: next,
                        walletId: rule.walletId,
                        image: null,
                        uid,
                    });

                    if (!res.success) {
                        // Real error (network etc.): stop here and retry next time, don't lose the occurrence
                        lastStatus = "skipped";
                        lastMessage = res.msg || "Could not create the transaction";
                        break;
                    }

                    ruleCreated++;
                    lastStatus = "created";
                    lastMessage = `Added on ${formatShort(next)}`;
                }

                loops++;
                next = getNextRunDate(next, rule.frequency, rule.anchorDay);
            }

            if (loops > 0 || deactivate || lastStatus) {
                await updateDoc(doc(firestore, "recurring", rule.id as string), {
                    nextRun: Timestamp.fromDate(next),
                    active: !deactivate,
                    lastRunAt: Timestamp.now(),
                    lastStatus,
                    lastMessage,
                    skippedCount: increment(ruleSkipped),
                });
            }

            summary.created += ruleCreated;
            summary.skipped += ruleSkipped;
        }
    } catch (err) {
        // Silent: it will simply run again next time the app opens
    } finally {
        isProcessing = false;
    }

    return summary;
};