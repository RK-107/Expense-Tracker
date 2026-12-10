import { expenseCatagories } from "@/constants/data";
import { TransactionType } from "@/types";
import { Timestamp } from "firebase/firestore";

export type DayStat = {
    key: string; // local date key: YYYY-MM-DD
    day: number; // 1..31
    weekday: string; // Mon, Tue ...
    date: Date;
    expense: number;
    income: number;
    count: number;
    transactions: TransactionType[];
};

export type CategoryStat = {
    key: string;
    label: string;
    total: number;
    percent: number;
    color: string;
    icon?: any;
};

export type MonthStats = {
    days: DayStat[];
    daysElapsed: number; // days counted so far (whole month for past months)
    totalExpense: number;
    totalIncome: number;
    net: number;
    avgPerDay: number;
    peakDay: DayStat | null;
    noSpendDays: number;
    transactionCount: number;
    categories: CategoryStat[];
};

// Firestore Timestamp / Date / string -> JS Date
export const toJsDate = (value: Date | Timestamp | string): Date => {
    if (value && typeof (value as Timestamp).toDate === "function") {
        return (value as Timestamp).toDate();
    }
    return new Date(value as any);
};

// Local date key (avoids the UTC shift you get with toISOString)
export const dateKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// 12500 -> "12,500", 99.5 -> "99.50"
export const formatMoney = (n: number) => {
    const value = Number(n) || 0;
    const fixed = Number.isInteger(value) ? String(value) : value.toFixed(2);
    const [intPart, decimals] = fixed.split(".");
    const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return decimals ? `${withCommas}.${decimals}` : withCommas;
};

export const buildMonthStats = (
    transactions: TransactionType[],
    year: number,
    month: number // 0-11
): MonthStats => {
    const today = new Date();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
    const daysElapsed = isCurrentMonth ? today.getDate() : daysInMonth;

    const days: DayStat[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(year, month, d);
        days.push({
            key: dateKey(date),
            day: d,
            weekday: date.toLocaleDateString("en-GB", { weekday: "short" }),
            date,
            expense: 0,
            income: 0,
            count: 0,
            transactions: [],
        });
    }

    const categoryTotals: Record<string, number> = {};
    let totalExpense = 0;
    let totalIncome = 0;
    let transactionCount = 0;

    transactions.forEach((t) => {
        const date = toJsDate(t.date);
        if (date.getFullYear() !== year || date.getMonth() !== month) return;

        const dayStat = days[date.getDate() - 1];
        const amount = Number(t.amount) || 0;

        dayStat.transactions.push(t);
        dayStat.count++;
        transactionCount++;

        if (t.type === "income") {
            dayStat.income += amount;
            totalIncome += amount;
        } else {
            dayStat.expense += amount;
            totalExpense += amount;
            const key = t.category || "Others";
            categoryTotals[key] = (categoryTotals[key] || 0) + amount;
        }
    });

    let peakDay: DayStat | null = null;
    days.forEach((d) => {
        if (d.expense > 0 && (!peakDay || d.expense > peakDay.expense)) peakDay = d;
    });

    const noSpendDays = days.slice(0, daysElapsed).filter((d) => d.expense === 0).length;
    const avgPerDay = daysElapsed > 0 ? Math.round((totalExpense / daysElapsed) * 100) / 100 : 0;

    const categories: CategoryStat[] = Object.entries(categoryTotals)
        .map(([key, total]) => ({
            key,
            label: expenseCatagories[key]?.label || key,
            total,
            percent: totalExpense > 0 ? (total / totalExpense) * 100 : 0,
            color: expenseCatagories[key]?.bgColor || "#525252",
            icon: expenseCatagories[key]?.icon,
        }))
        .sort((a, b) => b.total - a.total);

    return {
        days,
        daysElapsed,
        totalExpense,
        totalIncome,
        net: totalIncome - totalExpense,
        avgPerDay,
        peakDay,
        noSpendDays,
        transactionCount,
        categories,
    };
};

// Total expense of one month (used for the "vs last month" comparison)
export const getMonthExpenseTotal = (
    transactions: TransactionType[],
    year: number,
    month: number
): number => {
    let total = 0;
    transactions.forEach((t) => {
        if (t.type === "income") return;
        const date = toJsDate(t.date);
        if (date.getFullYear() === year && date.getMonth() === month) {
            total += Number(t.amount) || 0;
        }
    });
    return total;
};