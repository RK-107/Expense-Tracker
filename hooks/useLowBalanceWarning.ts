import { useEffect } from 'react'
import { Alert } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuth } from '@/contexts/authContext'
import { getLowBalanceLimit, getTotalBalance } from '@/service/balanceAlertService'


let checkedUid: string | null = null;

const useLowBalanceWarning = () => {
    const { user } = useAuth();
    const router = useRouter();
    const uid = user?.uid;

    useEffect(() => {
        if (!uid || checkedUid === uid) return;
        checkedUid = uid;
        let cancelled = false;

        (async () => {
            try {
                const limit = await getLowBalanceLimit(uid);
                if (!limit || cancelled) return;

                const total = await getTotalBalance(uid);
                if (cancelled) return;

                if (total < limit) {
                    Alert.alert(
                        "Low balance",
                        `Your total balance is ${total.toFixed(2)}৳, which is below your limit of ${limit.toFixed(2)}৳.\n\nPlease add some income to your wallet.`,
                        [
                            { text: "Later", style: "cancel" },
                            {
                                text: "Add income",
                                onPress: () => router.push('/(modals)/transactionModal' as any),
                            },
                        ]
                    );
                }
            } catch (err) {
                
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [uid]);

    // Reset when the tabs unmount (logout), so the next login is checked again
    useEffect(() => {
        return () => {
            checkedUid = null;
        };
    }, []);
}

export default useLowBalanceWarning