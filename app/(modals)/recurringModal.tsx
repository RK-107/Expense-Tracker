import { Alert, ScrollView, StyleSheet, Switch, TouchableOpacity, View } from 'react-native'
import React, { useMemo } from 'react'
import Typo from '@/components/ui/Typo'
import { colors, radius, spacingX, spacingY } from '@/constants/Theme'
import { verticalScale } from '@/Utilites/Styles'
import ModalWrapper from '@/components/ModalWrapper'
import Header from '@/components/Header'
import BackButton from '@/components/ui/BackButton'
import Button from '@/components/ui/Button'
import Loading from '@/components/ui/Loading'
import * as Icons from 'phosphor-react-native'
import { where } from 'firebase/firestore'
import { Timestamp } from 'firebase/firestore'
import { useRouter } from 'expo-router'
import { useAuth } from '@/contexts/authContext'
import useFetchData from '@/hooks/useFetchData'
import { WalletType } from '@/types'
import { expenseCatagories, incomeCatagory } from '@/constants/data'
import {
    deleteRecurring,
    RecurringType,
    toggleRecurring,
} from '@/service/recurringService'

const toDate = (value: Timestamp | Date): Date =>
    value && typeof (value as Timestamp).toDate === 'function'
        ? (value as Timestamp).toDate()
        : new Date(value as any)

const RecurringModal = () => {
    const router = useRouter();
    const { user } = useAuth();

    
    const { data: rules, loading } = useFetchData<RecurringType>("recurring", [
        where("uid", "==", user?.uid),
    ]);
    const { data: wallets } = useFetchData<WalletType>("wallets", [
        where("uid", "==", user?.uid),
    ]);

    const sortedRules = useMemo(
        () =>
            [...rules].sort(
                (a, b) =>
                    (a.created ? toDate(a.created).getTime() : 0) -
                    (b.created ? toDate(b.created).getTime() : 0)
            ).reverse(),
        [rules]
    );

    const walletName = (id: string) => wallets.find((w) => w.id === id)?.name || 'Unknown wallet';

    const onToggle = async (rule: RecurringType, value: boolean) => {
        const res = await toggleRecurring(rule, value);
        if (!res.success) Alert.alert("Auto Transaction", res.msg);
    };

    const confirmDelete = (rule: RecurringType) => {
        Alert.alert(
            "Confirm",
            "Delete this auto transaction?\nTransactions it already created will stay.",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        const res = await deleteRecurring(rule.id as string);
                        if (!res.success) Alert.alert("Auto Transaction", res.msg);
                    },
                },
            ]
        );
    };

    return (
        <ModalWrapper>
            <View style={styles.container}>
                <Header
                    title='Auto Transactions'
                    leftIcon={<BackButton />}
                    style={{ marginBottom: spacingY._10 }}
                />

                <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
                    {loading && <Loading />}

                    {!loading && sortedRules.length === 0 && (
                        <Typo
                            size={15}
                            color={colors.neutral400}
                            style={{ textAlign: 'center', marginTop: spacingY._30 }}
                        >
                            No auto transactions yet.{'\n'}Tap the button below to add one.
                        </Typo>
                    )}

                    {sortedRules.map((rule) => {
                        const category =
                            rule.type === 'income'
                                ? incomeCatagory
                                : expenseCatagories[rule.category || ''];
                        const IconComponent = category?.icon;
                        const isIncome = rule.type === 'income';
                        const nextDate = toDate(rule.nextRun).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                        });

                        return (
                            <View key={rule.id} style={[styles.card, !rule.active && { opacity: 0.55 }]}>
                                <View style={styles.cardTop}>
                                    <View style={[styles.icon, { backgroundColor: category?.bgColor || colors.neutral600 }]}>
                                        {IconComponent && (
                                            <IconComponent
                                                size={verticalScale(24)}
                                                weight='fill'
                                                color={colors.white}
                                            />
                                        )}
                                    </View>

                                    <View style={{ flex: 1, gap: 2 }}>
                                        <Typo size={16} fontWeight={'600'}>
                                            {category?.label || 'Auto'}
                                        </Typo>
                                        <Typo size={12} color={colors.neutral400} textProps={{ numberOfLines: 1 }}>
                                            {rule.frequency === 'daily' ? 'Every day' : 'Every month'} · {walletName(rule.walletId)}
                                        </Typo>
                                    </View>

                                    <Typo
                                        size={16}
                                        fontWeight={'600'}
                                        color={isIncome ? colors.ujjolgreen : '#F51C1C'}
                                    >
                                        {isIncome ? '+' : '-'}{rule.amount}৳
                                    </Typo>
                                </View>

                                <View style={styles.divider} />

                                <View style={styles.cardBottom}>
                                    <View style={{ flex: 1, gap: 3 }}>
                                        <Typo size={13} color={colors.neutral300}>
                                            {rule.active ? `Next: ${nextDate}` : 'Paused'}
                                        </Typo>
                                        {!!rule.lastMessage && (
                                            <Typo
                                                size={12}
                                                color={rule.lastStatus === 'skipped' ? colors.rose : colors.neutral400}
                                            >
                                                {rule.lastMessage}
                                            </Typo>
                                        )}
                                        {!!rule.skippedCount && rule.skippedCount > 0 && (
                                            <Typo size={12} color={colors.neutral500}>
                                                Skipped so far: {rule.skippedCount}
                                            </Typo>
                                        )}
                                    </View>

                                    <Switch
                                        value={rule.active}
                                        onValueChange={(value) => onToggle(rule, value)}
                                        trackColor={{ false: colors.neutral600, true: colors.primary }}
                                        thumbColor={colors.white}
                                    />
                                    <TouchableOpacity onPress={() => confirmDelete(rule)} style={styles.deleteButton}>
                                        <Icons.Trash size={verticalScale(20)} color={colors.rose} weight='bold' />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        );
                    })}
                </ScrollView>
            </View>

            <View style={styles.footer}>
                <Button
                    onPress={() => router.push('/(modals)/recurringFormModal' as any)}
                    style={{ flex: 1 }}
                >
                    <View style={styles.buttonContent}>
                        <Icons.Plus color={colors.black} size={verticalScale(22)} weight='bold' />
                        <Typo color={colors.black} fontWeight={"700"} size={18}>
                            Add auto transaction
                        </Typo>
                    </View>
                </Button>
            </View>
        </ModalWrapper>
    )
}

export default RecurringModal

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: spacingY._20,
    },
    list: {
        gap: spacingY._15,
        paddingVertical: spacingY._15,
        paddingBottom: spacingY._40,
    },
    card: {
        backgroundColor: colors.neutral900,
        borderRadius: radius._17,
        borderCurve: 'continuous',
        padding: spacingY._15,
        gap: spacingY._12,
    },
    cardTop: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacingX._12,
    },
    cardBottom: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacingX._10,
    },
    icon: {
        height: verticalScale(44),
        aspectRatio: 1,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: radius._12,
        borderCurve: 'continuous',
    },
    divider: {
        height: 1,
        backgroundColor: colors.neutral700,
    },
    deleteButton: {
        padding: spacingX._5,
    },
    footer: {
        alignItems: "center",
        flexDirection: "row",
        justifyContent: "center",
        paddingHorizontal: spacingX._20,
        paddingTop: spacingY._15,
        borderTopColor: colors.neutral700,
        marginBottom: spacingY._5,
        borderTopWidth: 1,
    },
    buttonContent: {
        flexDirection: "row",
        alignItems: "center",
        gap: spacingX._10,
    },
})