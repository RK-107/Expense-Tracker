import { useEffect } from 'react'
import { AppState } from 'react-native'
import { useAuth } from '@/contexts/authContext'
import { processRecurringTransactions } from '@/service/recurringService'


const useRecurringProcessor = () => {
    const { user } = useAuth();
    const uid = user?.uid;

    useEffect(() => {
        if (!uid) return;

        processRecurringTransactions(uid);

        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') {
                processRecurringTransactions(uid);
            }
        });

        return () => subscription.remove();
    }, [uid]);
}

export default useRecurringProcessor