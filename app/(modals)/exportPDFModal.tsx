import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native'
import React, { useMemo, useState } from 'react'
import Typo from '@/components/ui/Typo'
import { colors, radius, spacingX, spacingY } from '@/constants/Theme'
import { verticalScale } from '@/Utilites/Styles'
import ModalWrapper from '@/components/ModalWrapper'
import Header from '@/components/Header'
import BackButton from '@/components/ui/BackButton'
import Button from '@/components/ui/Button'
import Loading from '@/components/ui/Loading'
import { Dropdown } from 'react-native-element-dropdown'
import * as Icons from 'phosphor-react-native'
import { orderBy, where } from 'firebase/firestore'
import { useAuth } from '@/contexts/authContext'
import useFetchData from '@/hooks/useFetchData'
import { TransactionType, WalletType } from '@/types'
import {
    generateTransactionsPdf,
    getPeriodStart,
    PdfOptions,
    PeriodKey,
    PERIODS,
    savePdfToPhone,
    toJsDate,
    TypeFilter,
    TYPE_FILTERS,
} from '@/service/pdfservice'


const ExportPdfModal = () => {
    const { user } = useAuth();

    const [period, setPeriod] = useState<PeriodKey>('month');
    const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
    const [walletId, setWalletId] = useState<string>('all');
    const [exporting, setExporting] = useState(false);

    const { data: allTransactions, loading: transactionLoading } = useFetchData<TransactionType>("transactions", [
        where("uid", "==", user?.uid),
        orderBy("date", "desc"),
    ]);
    const { data: wallets } = useFetchData<WalletType>("wallets", [
        where("uid", "==", user?.uid),
        orderBy("created", "desc"),
    ]);

    // Apply the selected filters
    const filtered = useMemo(() => {
        const start = getPeriodStart(period);
        return allTransactions.filter((item) => {
            if (start && toJsDate(item.date) < start) return false;
            if (typeFilter !== 'all' && item.type !== typeFilter) return false;
            if (walletId !== 'all' && item.walletId !== walletId) return false;
            return true;
        });
    }, [allTransactions, period, typeFilter, walletId]);

    const totals = useMemo(() => {
        let income = 0;
        let expense = 0;
        filtered.forEach((t) => {
            if (t.type === 'income') income += Number(t.amount);
            else expense += Number(t.amount);
        });
        return { income, expense, net: income - expense };
    }, [filtered]);

    const walletOptions = [
        { label: 'All wallets', value: 'all' },
        ...wallets.map((w) => ({ label: w.name, value: w.id as string })),
    ];

    const buildOptions = (): PdfOptions => ({
        transactions: filtered,
        wallets,
        userName: user?.name || "",
        periodLabel: PERIODS.find((p) => p.key === period)?.label || "",
        typeLabel: TYPE_FILTERS.find((t) => t.key === typeFilter)?.label || "",
        walletLabel: walletOptions.find((w) => w.value === walletId)?.label || "All wallets",
    });

    // Share sheet (send to other apps, print, etc.)
    const onExport = async () => {
        if (filtered.length === 0) {
            Alert.alert("Export PDF", "No transactions found for the selected filters.");
            return;
        }
        setExporting(true);
        const res = await generateTransactionsPdf(buildOptions());
        setExporting(false);
        if (!res.success) {
            Alert.alert("Export PDF", res.msg);
        }
    };

    // Save the file directly on the phone
    const onSave = async () => {
        if (filtered.length === 0) {
            Alert.alert("Export PDF", "No transactions found for the selected filters.");
            return;
        }
        setExporting(true);
        const res = await savePdfToPhone(buildOptions());
        setExporting(false);
        if (res.success) {
            if (res.msg) Alert.alert("Export PDF", res.msg);
        } else {
            Alert.alert("Export PDF", res.msg);
        }
    };

    const Chip = ({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) => (
        <TouchableOpacity
            onPress={onPress}
            style={[styles.chip, selected && styles.chipSelected]}
        >
            <Typo
                size={14}
                fontWeight={selected ? '700' : '500'}
                color={selected ? colors.black : colors.neutral200}
            >
                {label}
            </Typo>
        </TouchableOpacity>
    );

    return (
        <ModalWrapper>
            <View style={styles.container}>
                <Header
                    title='Export PDF'
                    leftIcon={<BackButton />}
                    style={{ marginBottom: spacingY._10 }}
                />

                <ScrollView contentContainerStyle={styles.form} showsVerticalScrollIndicator={false}>
                    {/* Period */}
                    <View style={styles.inputContainer}>
                        <Typo color={colors.neutral200} size={16}>Period</Typo>
                        <View style={styles.chipRow}>
                            {PERIODS.map((p) => (
                                <Chip
                                    key={p.key}
                                    label={p.label}
                                    selected={period === p.key}
                                    onPress={() => setPeriod(p.key)}
                                />
                            ))}
                        </View>
                    </View>

                    {/* Type */}
                    <View style={styles.inputContainer}>
                        <Typo color={colors.neutral200} size={16}>Type</Typo>
                        <View style={styles.chipRow}>
                            {TYPE_FILTERS.map((t) => (
                                <Chip
                                    key={t.key}
                                    label={t.label}
                                    selected={typeFilter === t.key}
                                    onPress={() => setTypeFilter(t.key)}
                                />
                            ))}
                        </View>
                    </View>

                    {/* Wallet */}
                    <View style={styles.inputContainer}>
                        <Typo color={colors.neutral200} size={16}>Wallet</Typo>
                        <Dropdown
                            style={styles.dropDownContainer}
                            activeColor={colors.neutral700}
                            selectedTextStyle={styles.dropDownSelectedText}
                            iconStyle={styles.dropDownIcon}
                            data={walletOptions}
                            maxHeight={300}
                            labelField="label"
                            valueField="value"
                            itemTextStyle={styles.dropDownItemText}
                            itemContainerStyle={styles.dropDownItemContainer}
                            containerStyle={styles.dropDownListContainer}
                            value={walletId}
                            onChange={(item) => setWalletId(item.value)}
                        />
                    </View>

                    {/* Summary */}
                    <View style={styles.inputContainer}>
                        <Typo color={colors.neutral200} size={16}>Report preview</Typo>
                        <View style={styles.summaryCard}>
                            {transactionLoading ? (
                                <Loading />
                            ) : (
                                <>
                                    <View style={styles.summaryRow}>
                                        <Typo color={colors.neutral400} size={14}>Transactions</Typo>
                                        <Typo size={15} fontWeight={'600'}>{filtered.length}</Typo>
                                    </View>
                                    <View style={styles.summaryRow}>
                                        <Typo color={colors.neutral400} size={14}>Income</Typo>
                                        <Typo size={15} fontWeight={'600'} color={colors.ujjolgreen}>
                                            {totals.income.toFixed(2)}৳
                                        </Typo>
                                    </View>
                                    <View style={styles.summaryRow}>
                                        <Typo color={colors.neutral400} size={14}>Expense</Typo>
                                        <Typo size={15} fontWeight={'600'} color={"#F51C1C"}>
                                            {totals.expense.toFixed(2)}৳
                                        </Typo>
                                    </View>
                                    <View style={styles.divider} />
                                    <View style={styles.summaryRow}>
                                        <Typo color={colors.neutral200} size={14}>Net</Typo>
                                        <Typo
                                            size={17}
                                            fontWeight={'700'}
                                            color={totals.net >= 0 ? colors.ujjolgreen : "#F51C1C"}
                                        >
                                            {totals.net < 0 ? '-' : ''}{Math.abs(totals.net).toFixed(2)}৳
                                        </Typo>
                                    </View>
                                </>
                            )}
                        </View>
                    </View>
                </ScrollView>
            </View>

            <View style={styles.footer}>
                {/* Save directly to the phone */}
                <Button
                    onPress={onSave}
                    loading={exporting}
                    style={{ backgroundColor: colors.neutral700 }}
                >
                    <View style={styles.buttonContent}>
                        <Icons.DownloadSimple color={colors.white} size={verticalScale(22)} weight='bold' />
                        <Typo color={colors.white} fontWeight={"700"} size={18}>
                            Save to phone
                        </Typo>
                    </View>
                </Button>

                {/* Share sheet */}
                <Button onPress={onExport} loading={exporting}>
                    <View style={styles.buttonContent}>
                        <Icons.FilePdf color={colors.black} size={verticalScale(22)} weight='bold' />
                        <Typo color={colors.black} fontWeight={"700"} size={18}>
                            Create PDF
                        </Typo>
                    </View>
                </Button>
            </View>
        </ModalWrapper>
    )
}

export default ExportPdfModal

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: spacingY._20,
    },
    form: {
        gap: spacingY._25,
        paddingVertical: spacingY._15,
        paddingBottom: spacingY._40,
    },
    inputContainer: {
        gap: spacingX._10,
    },
    chipRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacingX._10,
    },
    chip: {
        backgroundColor: colors.neutral700,
        paddingVertical: spacingY._10,
        paddingHorizontal: spacingX._15,
        borderRadius: radius._15,
        borderCurve: "continuous",
    },
    chipSelected: {
        backgroundColor: colors.primary,
    },
    summaryCard: {
        backgroundColor: colors.neutral900,
        borderRadius: radius._17,
        borderCurve: "continuous",
        padding: spacingY._15,
        gap: spacingY._12,
        minHeight: verticalScale(60),
    },
    summaryRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    divider: {
        height: 1,
        backgroundColor: colors.neutral700,
    },
    footer: {
        flexDirection: "column",
        alignItems: "stretch",
        paddingHorizontal: spacingX._20,
        gap: spacingY._10,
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
    dropDownContainer: {
        height: verticalScale(54),
        borderWidth: 1,
        borderColor: colors.neutral300,
        paddingHorizontal: spacingX._15,
        borderRadius: radius._15,
        borderCurve: "continuous",
    },
    dropDownItemText: {
        color: colors.white,
    },
    dropDownSelectedText: {
        color: colors.white,
        fontSize: verticalScale(14),
    },
    dropDownListContainer: {
        backgroundColor: colors.neutral900,
        borderRadius: radius._15,
        borderCurve: "continuous",
        paddingVertical: spacingY._7,
        top: 5,
        borderColor: colors.neutral500,
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 1,
        shadowRadius: 15,
        elevation: 5,
    },
    dropDownItemContainer: {
        borderRadius: radius._15,
        marginHorizontal: spacingX._7,
    },
    dropDownIcon: {
        height: verticalScale(30),
        tintColor: colors.neutral300,
    },
})