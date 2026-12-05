import { expenseCatagories } from "@/constants/data";
import { ResponseType, TransactionType, WalletType } from "@/types";
import { Timestamp } from "firebase/firestore";
import { Platform } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
// Expo SDK 54+: use "expo-file-system/legacy". On SDK 53 or older, use "expo-file-system".
import * as FileSystem from "expo-file-system/legacy";

export type PeriodKey = "7d" | "month" | "30d" | "year" | "all";
export type TypeFilter = "all" | "income" | "expense";

export const PERIODS: { key: PeriodKey; label: string }[] = [
    { key: "7d", label: "Last 7 days" },
    { key: "month", label: "This month" },
    { key: "30d", label: "Last 30 days" },
    { key: "year", label: "This year" },
    { key: "all", label: "All time" },
];

export const TYPE_FILTERS: { key: TypeFilter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "income", label: "Income" },
    { key: "expense", label: "Expense" },
];

// Firestore Timestamp / Date / string -> JS Date
export const toJsDate = (value: Date | Timestamp | string): Date => {
    if (value && typeof (value as Timestamp).toDate === "function") {
        return (value as Timestamp).toDate();
    }
    return new Date(value as any);
};

// Returns the start date of the selected period (null = no lower limit)
export const getPeriodStart = (key: PeriodKey): Date | null => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    switch (key) {
        case "7d":
            startOfToday.setDate(startOfToday.getDate() - 6);
            return startOfToday;
        case "30d":
            startOfToday.setDate(startOfToday.getDate() - 29);
            return startOfToday;
        case "month":
            return new Date(now.getFullYear(), now.getMonth(), 1);
        case "year":
            return new Date(now.getFullYear(), 0, 1);
        default:
            return null;
    }
};

const money = (n: number) =>
    Number(n || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

const escapeHtml = (text: string) =>
    (text || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

const formatDate = (d: Date) =>
    d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

export type PdfOptions = {
    transactions: TransactionType[];
    wallets: WalletType[];
    userName: string;
    periodLabel: string;
    typeLabel: string;
    walletLabel: string;
};

const buildHtml = ({
    transactions,
    wallets,
    userName,
    periodLabel,
    typeLabel,
    walletLabel,
}: PdfOptions) => {
    const walletNames: Record<string, string> = {};
    wallets.forEach((w) => {
        if (w.id) walletNames[w.id] = w.name;
    });

    let totalIncome = 0;
    let totalExpense = 0;
    transactions.forEach((t) => {
        if (t.type === "income") totalIncome += Number(t.amount);
        else totalExpense += Number(t.amount);
    });
    const net = totalIncome - totalExpense;

    const rows = transactions
        .map((t) => {
            const isIncome = t.type === "income";
            const category = isIncome
                ? "Income"
                : expenseCatagories[t.category || ""]?.label || t.category || "-";
            return `
        <tr>
          <td>${formatDate(toJsDate(t.date))}</td>
          <td>${escapeHtml(category)}</td>
          <td>${escapeHtml(walletNames[t.walletId] || "-")}</td>
          <td>${escapeHtml(t.description || "-")}</td>
          <td class="amount ${isIncome ? "income" : "expense"}">
            ${isIncome ? "+" : "-"}${money(t.amount)} ৳
          </td>
        </tr>`;
        })
        .join("");

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    @page { margin: 28px; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, Roboto, Helvetica, Arial, sans-serif; color: #171717; font-size: 12px; }
    h1 { font-size: 22px; margin: 0 0 4px; }
    .meta { color: #525252; margin-bottom: 18px; line-height: 1.6; }
    .summary { display: flex; gap: 10px; margin-bottom: 20px; }
    .box { flex: 1; border: 1px solid #d4d4d4; border-radius: 8px; padding: 10px 12px; }
    .box .label { color: #737373; font-size: 11px; margin-bottom: 4px; }
    .box .value { font-size: 15px; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; background: #f5f5f5; padding: 8px; font-size: 11px; border-bottom: 1px solid #d4d4d4; }
    td { padding: 8px; border-bottom: 1px solid #e5e5e5; vertical-align: top; }
    tr { page-break-inside: avoid; }
    .amount { text-align: right; white-space: nowrap; font-weight: 600; }
    th.amount { text-align: right; }
    .income { color: #15803d; }
    .expense { color: #dc2626; }
    .footer { margin-top: 20px; color: #a3a3a3; font-size: 10px; text-align: center; }
  </style>
</head>
<body>
  <h1>Transaction Report</h1>
  <div class="meta">
    <div>Account: ${escapeHtml(userName || "-")}</div>
    <div>Period: ${escapeHtml(periodLabel)} &nbsp;|&nbsp; Type: ${escapeHtml(typeLabel)} &nbsp;|&nbsp; Wallet: ${escapeHtml(walletLabel)}</div>
    <div>Generated on ${formatDate(new Date())}</div>
  </div>

  <div class="summary">
    <div class="box"><div class="label">Total income</div><div class="value income">${money(totalIncome)} ৳</div></div>
    <div class="box"><div class="label">Total expense</div><div class="value expense">${money(totalExpense)} ৳</div></div>
    <div class="box"><div class="label">Net</div><div class="value ${net >= 0 ? "income" : "expense"}">${net < 0 ? "-" : ""}${money(Math.abs(net))} ৳</div></div>
    <div class="box"><div class="label">Transactions</div><div class="value">${transactions.length}</div></div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Category</th>
        <th>Wallet</th>
        <th>Description</th>
        <th class="amount">Amount</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>

  <div class="footer">Created with your Expense Tracker app</div>
</body>
</html>`;
};

// Builds the PDF file and opens the share sheet (send / print / other apps)
export const generateTransactionsPdf = async (
    options: PdfOptions
): Promise<ResponseType> => {
    try {
        const { uri } = await Print.printToFileAsync({
            html: buildHtml(options),
            base64: false,
        });

        if (!(await Sharing.isAvailableAsync())) {
            return {
                success: false,
                msg: "Sharing is not available on this device.",
            };
        }

        await Sharing.shareAsync(uri, {
            mimeType: "application/pdf",
            dialogTitle: "Share transaction report",
            UTI: "com.adobe.pdf",
        });

        return { success: true, data: uri };
    } catch (err: any) {
        return { success: false, msg: err?.message || "Failed to create the PDF" };
    }
};

// Android: lets the user pick a folder (e.g. Downloads) and saves the PDF there.
// iOS: opens the share sheet, where "Save to Files" is available.
export const savePdfToPhone = async (
    options: PdfOptions
): Promise<ResponseType> => {
    try {
        const { uri } = await Print.printToFileAsync({
            html: buildHtml(options),
            base64: false,
        });

        if (Platform.OS === "android") {
            const SAF = FileSystem.StorageAccessFramework;
            const perm = await SAF.requestDirectoryPermissionsAsync();
            if (!perm.granted) {
                return { success: false, msg: "Folder permission was not granted." };
            }

            const base64 = await FileSystem.readAsStringAsync(uri, {
                encoding: FileSystem.EncodingType.Base64,
            });
            const fileName = `transactions-${Date.now()}`;
            const fileUri = await SAF.createFileAsync(
                perm.directoryUri,
                fileName,
                "application/pdf"
            );
            await FileSystem.writeAsStringAsync(fileUri, base64, {
                encoding: FileSystem.EncodingType.Base64,
            });

            return { success: true, msg: "PDF saved to the selected folder." };
        }

        // iOS
        if (!(await Sharing.isAvailableAsync())) {
            return {
                success: false,
                msg: "Sharing is not available on this device.",
            };
        }
        await Sharing.shareAsync(uri, {
            mimeType: "application/pdf",
            UTI: "com.adobe.pdf",
        });
        return { success: true };
    } catch (err: any) {
        return { success: false, msg: err?.message || "Failed to save the PDF" };
    }
};