import { firestore } from "@/config/firebase";
import { ResponseType } from "@/types";
import {
    collection,
    deleteField,
    doc,
    getDoc,
    getDocs,
    query,
    setDoc,
    where,
} from "firebase/firestore";

// The limit is saved on the user's own document: users/{uid}.lowBalanceLimit
export const getLowBalanceLimit = async (uid: string): Promise<number | null> => {
    try {
        const snap = await getDoc(doc(firestore, "users", uid));
        if (!snap.exists()) return null;
        const value = Number(snap.data()?.lowBalanceLimit);
        return Number.isFinite(value) && value > 0 ? value : null;
    } catch (err) {
        return null;
    }
};


export const setLowBalanceLimit = async (
    uid: string,
    limit: number | null
): Promise<ResponseType> => {
    try {
        await setDoc(
            doc(firestore, "users", uid),
            { lowBalanceLimit: limit && limit > 0 ? limit : deleteField() },
            { merge: true }
        );
        return { success: true };
    } catch (err: any) {
        return { success: false, msg: err?.message || "Failed to save the limit" };
    }
};

// Sum of all wallet balances (same total the Home card shows)
export const getTotalBalance = async (uid: string): Promise<number> => {
    const snapshot = await getDocs(
        query(collection(firestore, "wallets"), where("uid", "==", uid))
    );
    let total = 0;
    snapshot.forEach((walletDoc) => {
        total += Number(walletDoc.data()?.amount || 0);
    });
    return total;
};