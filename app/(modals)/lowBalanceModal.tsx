import { Alert, ScrollView, StyleSheet, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import Typo from '@/components/ui/Typo'
import { colors, radius, spacingX, spacingY } from '@/constants/Theme'
import { scale, verticalScale } from '@/Utilites/Styles'
import ModalWrapper from '@/components/ModalWrapper'
import Header from '@/components/Header'
import BackButton from '@/components/ui/BackButton'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Loading from '@/components/ui/Loading'
import { orderBy, where } from 'firebase/firestore'
import { useRouter } from 'expo-router'
import { useAuth } from '@/contexts/authContext'
import useFetchData from '@/hooks/useFetchData'
import { WalletType } from '@/types'
import { getLowBalanceLimit, setLowBalanceLimit } from '@/service/balanceAlertService'

const LowBalanceModal = () => {
    const router = useRouter();
    const { user } = useAuth();

    const [limitText, setLimitText] = useState('');
    const [savedLimit, setSavedLimit] = useState<number | null>(null);
    const [initialLoading, setInitialLoading] = useState(true);
    const [loading, setLoading] = useState(false);

    const { data: wallets } = useFetchData<WalletType>("wallets", [
        where("uid", "==", user?.uid),
        orderBy("created", "desc"),
    ]);

    const totalBalance = wallets.reduce((sum, w) => sum + Number(w.amount || 0), 0);

    useEffect(() => {
        const load = async () => {
            if (!user?.uid) return;
            const limit = await getLowBalanceLimit(user.uid);
            setSavedLimit(limit);
            setLimitText(limit ? String(limit) : '');
            setInitialLoading(false);
        };
        load();
    }, [user?.uid]);

    const onSave = async () => {
        const value = Number(limitText);
        if (!value || value <= 0) {
            Alert.alert("Low Balance Alert", "Please enter an amount greater than 0");
            return;
        }
        if (!user?.uid) return;

        setLoading(true);
        const res = await setLowBalanceLimit(user.uid, value);
        setLoading(false);

        if (res.success) {
            setSavedLimit(value);
            router.back();
        } else {
            Alert.alert("Low Balance Alert", res.msg);
        }
    };

    const onRemove = () => {
        Alert.alert("Confirm", "Remove the low balance alert?", [
            { text: "Cancel", style: "cancel" },
            {
                text: "Remove",
                style: "destructive",
                onPress: async () => {
                    if (!user?.uid) return;
                    setLoading(true);
                    const res = await setLowBalanceLimit(user.uid, null);
                    setLoading(false);
                    if (res.success) {
                        setSavedLimit(null);
                        setLimitText('');
                    } else {
                        Alert.alert("Low Balance Alert", res.msg);
                    }
                },
            },
        ]);
    };

    const typedLimit = Number(limitText);
    const isLow = typedLimit > 0 && totalBalance < typedLimit;

    return (
        <ModalWrapper>
            <View style={styles.container}>
                <Header
                    title='Low Balance Alert'
                    leftIcon={<BackButton />}
                    style={{ marginBottom: spacingY._10 }}
                />

                {initialLoading ? (
                    <Loading />
                ) : (
                    <ScrollView contentContainerStyle={styles.form} showsVerticalScrollIndicator={false}>
                        {/* Current balance */}
                        <View style={styles.balanceCard}>
                            <Typo size={14} color={colors.neutral400}>Current total balance</Typo>
                            <Typo size={30} fontWeight={'700'}>{totalBalance.toFixed(2)}৳</Typo>
                        </View>

                        {/* Limit input */}
                        <View style={styles.inputContainer}>
                            <Typo color={colors.neutral200} size={16}>Warn me when balance is below (৳)</Typo>
                            <Input
                                value={limitText}
                                keyboardType="numeric"
                                placeholder='e.g. 1000'
                                onChangeText={(value) => {
                                    const cleaned = value.replace(/[^0-9.]/g, "");
                                    const parts = cleaned.split(".");
                                    setLimitText(parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : cleaned);
                                }}
                            />
                        </View>

                        {/* Live status */}
                        {typedLimit > 0 && (
                            <Typo size={14} color={isLow ? colors.rose : colors.ujjolgreen}>
                                {isLow
                                    ? "Your balance is already below this limit. You will get a warning when you log in."
                                    : "Your balance is above this limit. You will be warned if it drops below."}
                            </Typo>
                        )}

                        <Typo size={13} color={colors.neutral400}>
                            The warning appears when you log in or open the app.
                        </Typo>
                    </ScrollView>
                )}
            </View>

            <View style={styles.footer}>
                {savedLimit !== null && !loading && (
                    <Button
                        onPress={onRemove}
                        style={{
                            backgroundColor: colors.rose,
                            paddingHorizontal: spacingX._20,
                        }}
                    >
                        <Typo color={colors.white} fontWeight={"700"} size={16}>
                            Remove
                        </Typo>
                    </Button>
                )}
                <Button onPress={onSave} loading={loading} style={{ flex: 1 }}>
                    <Typo color={colors.black} fontWeight={"700"} size={18}>
                        Save
                    </Typo>
                </Button>
            </View>
        </ModalWrapper>
    )
}

export default LowBalanceModal

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: spacingY._20,
    },
    form: {
        gap: spacingY._20,
        paddingVertical: spacingY._15,
        paddingBottom: spacingY._40,
    },
    balanceCard: {
        backgroundColor: colors.neutral900,
        borderRadius: radius._17,
        borderCurve: "continuous",
        padding: spacingY._20,
        gap: spacingY._5,
        alignItems: "center",
    },
    inputContainer: {
        gap: spacingX._10,
    },
    footer: {
        alignItems: "center",
        flexDirection: "row",
        justifyContent: "center",
        paddingHorizontal: spacingX._20,
        gap: scale(12),
        paddingTop: spacingY._15,
        borderTopColor: colors.neutral700,
        marginBottom: spacingY._5,
        borderTopWidth: 1,
    },
})