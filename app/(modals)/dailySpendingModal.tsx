import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native'
import React, { useMemo, useState } from 'react'
import { BarChart } from 'react-native-gifted-charts'
import * as Icons from 'phosphor-react-native'
import { orderBy, where } from 'firebase/firestore'
import { useRouter } from 'expo-router'
import Typo from '@/components/ui/Typo'
import Loading from '@/components/ui/Loading'
import ModalWrapper from '@/components/ModalWrapper'
import Header from '@/components/Header'
import BackButton from '@/components/ui/BackButton'
import { colors, radius, spacingX, spacingY } from '@/constants/Theme'
import { scale, verticalScale } from '@/Utilites/Styles'
import { useAuth } from '@/contexts/authContext'
import useFetchData from '@/hooks/useFetchData'
import { TransactionType } from '@/types'
import { expenseCatagories, incomeCatagory } from '@/constants/data'
import {
    buildMonthStats,
    dateKey,
    formatMoney,
    getMonthExpenseTotal,
    toJsDate,
} from '@/service/dailySpendinService'


const EXPENSE_RED = '#F51C1C';

/* ---------- small reusable pieces ---------- */

const StatBlock = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
    <View style={styles.statBlock}>
        <Typo size={12} color={colors.neutral400}>{label}</Typo>
        <Typo size={16} fontWeight={'700'}>{value}</Typo>
        {!!sub && <Typo size={12} color={colors.neutral400}>{sub}</Typo>}
    </View>
)

const Chip = ({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) => (
    <TouchableOpacity onPress={onPress} style={[styles.chip, selected && styles.chipSelected]}>
        <Typo
            size={13}
            fontWeight={selected ? '700' : '500'}
            color={selected ? colors.black : colors.neutral200}
        >
            {label}
        </Typo>
    </TouchableOpacity>
)

const TransactionRow = ({ item, onPress }: { item: TransactionType; onPress: () => void }) => {
    const category = item.type === 'income' ? incomeCatagory : expenseCatagories[item.category || ''];
    const IconComponent = category?.icon;
    const isIncome = item.type === 'income';

    return (
        <TouchableOpacity style={styles.txRow} onPress={onPress}>
            <View style={[styles.txIcon, { backgroundColor: category?.bgColor || colors.neutral600 }]}>
                {IconComponent && (
                    <IconComponent size={verticalScale(18)} weight='fill' color={colors.white} />
                )}
            </View>
            <View style={{ flex: 1 }}>
                <Typo size={14}>{category?.label || 'Other'}</Typo>
                {!!item.description && (
                    <Typo size={11} color={colors.neutral400} textProps={{ numberOfLines: 1 }}>
                        {item.description}
                    </Typo>
                )}
            </View>
            <Typo size={14} fontWeight={'600'} color={isIncome ? colors.ujjolgreen : EXPENSE_RED}>
                {isIncome ? '+' : '-'}{formatMoney(Number(item.amount))}৳
            </Typo>
        </TouchableOpacity>
    )
}

/* ---------- screen ---------- */

const DailySpendingModal = () => {
    const router = useRouter();
    const { user } = useAuth();

    const now = new Date();
    const [monthDate, setMonthDate] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
    const [expandedDay, setExpandedDay] = useState<string | null>(null);
    const [showAllDays, setShowAllDays] = useState(false);

    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
    const todayKey = dateKey(now);

    const { data: allTransactions, loading } = useFetchData<TransactionType>("transactions", [
        where("uid", "==", user?.uid),
        orderBy("date", "desc"),
    ]);

    const stats = useMemo(
        () => buildMonthStats(allTransactions, year, month),
        [allTransactions, year, month]
    );

    const prevExpense = useMemo(
        () =>
            getMonthExpenseTotal(
                allTransactions,
                month === 0 ? year - 1 : year,
                month === 0 ? 11 : month - 1
            ),
        [allTransactions, year, month]
    );

    const changePercent =
        prevExpense > 0 ? ((stats.totalExpense - prevExpense) / prevExpense) * 100 : null;

    const monthLabel = monthDate.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    const monthShort = monthDate.toLocaleDateString('en-GB', { month: 'short' });

    const goToMonth = (delta: number) => {
        setMonthDate(new Date(year, month + delta, 1));
        setExpandedDay(null);
    };

    const toggleDay = (key: string) => setExpandedDay((prev) => (prev === key ? null : key));

    const openTransaction = (item: TransactionType) => {
        router.push({
            pathname: "/(modals)/transactionModal",
            params: {
                id: item?.id,
                type: item?.type,
                amount: item?.amount,
                catagory: item?.category?.toString(),
                date: toJsDate(item.date).toISOString(),
                description: item?.description,
                image: item?.image,
                uid: item?.uid,
                walletId: item?.walletId,
            },
        } as any)
    };

    // Bars: one per day (up to today for the current month)
    const chartData = stats.days.slice(0, stats.daysElapsed).map((d) => ({
        value: d.expense,
        label: String(d.day),
        frontColor:
            expandedDay === d.key
                ? colors.primary
                : d.expense === 0
                    ? colors.neutral700
                    : EXPENSE_RED,
        onPress: d.count > 0 ? () => toggleDay(d.key) : undefined,
    }));

    const visibleDays = stats.days
        .slice(0, stats.daysElapsed)
        .filter((d) => showAllDays || d.expense > 0 || d.income > 0)
        .reverse(); // latest day first

    const peakExpense = stats.peakDay ? stats.peakDay.expense : 0;
    const topCategories = stats.categories.slice(0, 5);

    return (
        <ModalWrapper style={{ backgroundColor: colors.neutral800 }}>
            <View style={styles.container}>
                <Header
                    title='Daily Spending'
                    leftIcon={<BackButton />}
                    style={{ marginBottom: spacingY._10 }}
                />

                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Month selector */}
                    <View style={styles.monthRow}>
                        <TouchableOpacity style={styles.monthButton} onPress={() => goToMonth(-1)}>
                            <Icons.CaretLeft size={verticalScale(20)} weight='bold' color={colors.white} />
                        </TouchableOpacity>
                        <Typo size={18} fontWeight={'600'}>{monthLabel}</Typo>
                        <TouchableOpacity
                            style={[styles.monthButton, isCurrentMonth && { opacity: 0.3 }]}
                            onPress={() => goToMonth(1)}
                            disabled={isCurrentMonth}
                        >
                            <Icons.CaretRight size={verticalScale(20)} weight='bold' color={colors.white} />
                        </TouchableOpacity>
                    </View>

                    {loading ? (
                        <Loading />
                    ) : stats.transactionCount === 0 ? (
                        <Typo
                            size={15}
                            color={colors.neutral400}
                            style={{ textAlign: 'center', marginTop: spacingY._30 }}
                        >
                            No transactions in {monthLabel}
                        </Typo>
                    ) : (
                        <>
                            {/* Summary card */}
                            <View style={styles.card}>
                                <Typo size={14} color={colors.neutral400}>Total spent in {monthShort}</Typo>
                                <Typo size={32} fontWeight={'700'} color={EXPENSE_RED}>
                                    {formatMoney(stats.totalExpense)}৳
                                </Typo>

                                {changePercent !== null && (
                                    <View style={styles.compareRow}>
                                        {changePercent >= 0 ? (
                                            <Icons.ArrowUp size={verticalScale(14)} weight='bold' color={colors.rose} />
                                        ) : (
                                            <Icons.ArrowDown size={verticalScale(14)} weight='bold' color={colors.ujjolgreen} />
                                        )}
                                        <Typo
                                            size={13}
                                            color={changePercent >= 0 ? colors.rose : colors.ujjolgreen}
                                        >
                                            {Math.abs(changePercent).toFixed(0)}% {changePercent >= 0 ? 'more' : 'less'} than last month
                                        </Typo>
                                    </View>
                                )}

                                <View style={styles.divider} />

                                <View style={styles.statsRow}>
                                    <StatBlock
                                        label='Daily average'
                                        value={`${formatMoney(stats.avgPerDay)}৳`}
                                    />
                                    <StatBlock
                                        label='Highest day'
                                        value={stats.peakDay ? `${stats.peakDay.day} ${monthShort}` : '-'}
                                        sub={stats.peakDay ? `${formatMoney(stats.peakDay.expense)}৳` : undefined}
                                    />
                                    <StatBlock
                                        label='No-spend days'
                                        value={String(stats.noSpendDays)}
                                    />
                                </View>
                            </View>

                            {/* Income / Net */}
                            <View style={styles.twoCards}>
                                <View style={[styles.card, styles.halfCard]}>
                                    <Typo size={13} color={colors.neutral400}>Income</Typo>
                                    <Typo size={18} fontWeight={'700'} color={colors.ujjolgreen}>
                                        +{formatMoney(stats.totalIncome)}৳
                                    </Typo>
                                </View>
                                <View style={[styles.card, styles.halfCard]}>
                                    <Typo size={13} color={colors.neutral400}>Net</Typo>
                                    <Typo
                                        size={18}
                                        fontWeight={'700'}
                                        color={stats.net >= 0 ? colors.ujjolgreen : EXPENSE_RED}
                                    >
                                        {stats.net < 0 ? '-' : '+'}{formatMoney(Math.abs(stats.net))}৳
                                    </Typo>
                                </View>
                            </View>

                            {/* Daily bar chart */}
                            <View style={styles.card}>
                                <Typo size={16} fontWeight={'600'}>Spending by day</Typo>
                                <Typo size={12} color={colors.neutral400}>Tap a bar to see that day's transactions</Typo>
                                {stats.totalExpense > 0 ? (
                                    <View style={{ marginTop: spacingY._10 }}>
                                        <BarChart
                                            data={chartData}
                                            barWidth={scale(9)}
                                            spacing={scale(10)}
                                            initialSpacing={scale(6)}
                                            roundedTop
                                            hideRules
                                            height={verticalScale(160)}
                                            yAxisThickness={0}
                                            xAxisThickness={0}
                                            yAxisLabelWidth={scale(48)}
                                            yAxisTextStyle={{ color: colors.neutral350, fontSize: verticalScale(10) }}
                                            xAxisLabelTextStyle={{ color: colors.neutral350, fontSize: verticalScale(9) }}
                                            noOfSections={4}
                                            minHeight={3}
                                        />
                                    </View>
                                ) : (
                                    <Typo size={14} color={colors.neutral400} style={{ marginTop: spacingY._10 }}>
                                        No spending this month
                                    </Typo>
                                )}
                            </View>

                            {/* Category breakdown */}
                            {topCategories.length > 0 && (
                                <View style={styles.card}>
                                    <Typo size={16} fontWeight={'600'}>Top categories</Typo>
                                    <View style={{ gap: spacingY._15, marginTop: spacingY._10 }}>
                                        {topCategories.map((cat) => {
                                            const IconComponent = cat.icon;
                                            return (
                                                <View key={cat.key} style={{ gap: spacingY._7 }}>
                                                    <View style={styles.catRow}>
                                                        <View style={[styles.catIcon, { backgroundColor: cat.color }]}>
                                                            {IconComponent && (
                                                                <IconComponent size={verticalScale(16)} weight='fill' color={colors.white} />
                                                            )}
                                                        </View>
                                                        <Typo size={14} style={{ flex: 1 }}>{cat.label}</Typo>
                                                        <Typo size={13} color={colors.neutral400}>
                                                            {cat.percent.toFixed(0)}%
                                                        </Typo>
                                                        <Typo size={14} fontWeight={'600'}>
                                                            {formatMoney(cat.total)}৳
                                                        </Typo>
                                                    </View>
                                                    <View style={styles.progressTrack}>
                                                        <View
                                                            style={[
                                                                styles.progressFill,
                                                                { width: `${Math.max(cat.percent, 2)}%`, backgroundColor: cat.color },
                                                            ]}
                                                        />
                                                    </View>
                                                </View>
                                            )
                                        })}
                                    </View>
                                </View>
                            )}

                            {/* Day by day list */}
                            <View style={{ gap: spacingY._12 }}>
                                <View style={styles.listHeader}>
                                    <Typo size={18} fontWeight={'600'}>Day by day</Typo>
                                    <View style={{ flexDirection: 'row', gap: spacingX._7 }}>
                                        <Chip
                                            label='Active days'
                                            selected={!showAllDays}
                                            onPress={() => setShowAllDays(false)}
                                        />
                                        <Chip
                                            label='All days'
                                            selected={showAllDays}
                                            onPress={() => setShowAllDays(true)}
                                        />
                                    </View>
                                </View>

                                {visibleDays.map((d) => {
                                    const isOpen = expandedDay === d.key;
                                    const barPercent = peakExpense > 0 ? (d.expense / peakExpense) * 100 : 0;

                                    return (
                                        <View key={d.key} style={styles.dayCard}>
                                            <TouchableOpacity
                                                style={styles.dayRow}
                                                onPress={() => d.count > 0 && toggleDay(d.key)}
                                                activeOpacity={d.count > 0 ? 0.7 : 1}
                                            >
                                                <View style={styles.dateBox}>
                                                    <Typo size={18} fontWeight={'700'}>{d.day}</Typo>
                                                    <Typo size={11} color={colors.neutral400}>{d.weekday}</Typo>
                                                </View>

                                                <View style={{ flex: 1, gap: 5 }}>
                                                    <View style={styles.dayTitleRow}>
                                                        <Typo size={14} color={colors.neutral200}>
                                                            {d.count === 0
                                                                ? 'No transactions'
                                                                : `${d.count} transaction${d.count > 1 ? 's' : ''}`}
                                                        </Typo>
                                                        {d.key === todayKey && (
                                                            <View style={styles.todayBadge}>
                                                                <Typo size={10} fontWeight={'700'} color={colors.black}>TODAY</Typo>
                                                            </View>
                                                        )}
                                                    </View>
                                                    <View style={styles.progressTrack}>
                                                        <View
                                                            style={[
                                                                styles.progressFill,
                                                                { width: `${barPercent}%`, backgroundColor: EXPENSE_RED },
                                                            ]}
                                                        />
                                                    </View>
                                                </View>

                                                <View style={{ alignItems: 'flex-end', minWidth: scale(70) }}>
                                                    <Typo
                                                        size={15}
                                                        fontWeight={'700'}
                                                        color={d.expense > 0 ? EXPENSE_RED : colors.neutral500}
                                                    >
                                                        {d.expense > 0 ? `-${formatMoney(d.expense)}৳` : '0৳'}
                                                    </Typo>
                                                    {d.income > 0 && (
                                                        <Typo size={11} color={colors.ujjolgreen}>
                                                            +{formatMoney(d.income)}৳
                                                        </Typo>
                                                    )}
                                                </View>

                                                {d.count > 0 && (
                                                    isOpen ? (
                                                        <Icons.CaretUp size={verticalScale(16)} weight='bold' color={colors.neutral400} />
                                                    ) : (
                                                        <Icons.CaretDown size={verticalScale(16)} weight='bold' color={colors.neutral400} />
                                                    )
                                                )}
                                            </TouchableOpacity>

                                            {isOpen && (
                                                <View style={styles.txList}>
                                                    {d.transactions.map((t) => (
                                                        <TransactionRow
                                                            key={t.id}
                                                            item={t}
                                                            onPress={() => openTransaction(t)}
                                                        />
                                                    ))}
                                                </View>
                                            )}
                                        </View>
                                    )
                                })}
                            </View>
                        </>
                    )}
                </ScrollView>
            </View>
        </ModalWrapper>
    )
}

export default DailySpendingModal

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: spacingX._20,
    },
    content: {
        gap: spacingY._15,
        paddingVertical: spacingY._10,
        paddingBottom: verticalScale(60),
    },
    monthRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    monthButton: {
        backgroundColor: colors.neutral700,
        padding: spacingX._10,
        borderRadius: 50,
    },
    card: {
        backgroundColor: colors.neutral900,
        borderRadius: radius._17,
        borderCurve: 'continuous',
        padding: spacingY._15,
        gap: spacingY._5,
    },
    twoCards: {
        flexDirection: 'row',
        gap: spacingX._12,
    },
    halfCard: {
        flex: 1,
    },
    compareRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacingX._5,
    },
    divider: {
        height: 1,
        backgroundColor: colors.neutral700,
        marginVertical: spacingY._10,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    statBlock: {
        flex: 1,
        gap: 2,
    },
    catRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacingX._10,
    },
    catIcon: {
        height: verticalScale(30),
        aspectRatio: 1,
        borderRadius: radius._10,
        borderCurve: 'continuous',
        justifyContent: 'center',
        alignItems: 'center',
    },
    progressTrack: {
        height: verticalScale(6),
        backgroundColor: colors.neutral700,
        borderRadius: 10,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 10,
    },
    listHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    chip: {
        backgroundColor: colors.neutral700,
        paddingVertical: spacingY._5,
        paddingHorizontal: spacingX._12,
        borderRadius: radius._15,
        borderCurve: 'continuous',
    },
    chipSelected: {
        backgroundColor: colors.primary,
    },
    dayCard: {
        backgroundColor: colors.neutral900,
        borderRadius: radius._17,
        borderCurve: 'continuous',
        overflow: 'hidden',
    },
    dayRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacingX._12,
        padding: spacingY._12,
    },
    dateBox: {
        width: verticalScale(44),
        alignItems: 'center',
        backgroundColor: colors.neutral800,
        borderRadius: radius._12,
        borderCurve: 'continuous',
        paddingVertical: spacingY._5,
    },
    dayTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacingX._7,
    },
    todayBadge: {
        backgroundColor: colors.primary,
        borderRadius: 6,
        paddingHorizontal: spacingX._5,
        paddingVertical: 1,
    },
    txList: {
        borderTopWidth: 1,
        borderTopColor: colors.neutral800,
        paddingHorizontal: spacingY._12,
        paddingVertical: spacingY._7,
        gap: spacingY._5,
    },
    txRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacingX._10,
        paddingVertical: spacingY._7,
    },
    txIcon: {
        height: verticalScale(32),
        aspectRatio: 1,
        borderRadius: radius._10,
        borderCurve: 'continuous',
        justifyContent: 'center',
        alignItems: 'center',
    },
})