
import { CategoryType, ExpenseCategoriesType } from '@/types';
import * as Icons from 'phosphor-react-native';
export const expenseCatagories: ExpenseCategoriesType = {
    groceries: {
        label: "Groceries",
        value: "groceries",
        icon: Icons.ShoppingCart,
        bgColor: "#485563"
    },
    rent: {
        label: "Rent",
        value: "rent",
        icon: Icons.House,
        bgColor: "#075985"
    },
    education: {
        label: "Education",
        value: "education",
        icon: Icons.GraduationCap,
        bgColor: "#7c3aed"
    },
    utilities: {
        label: "Utilities",
        value: "utilities",
        icon: Icons.Lightbulb,
        bgColor: "#ca8a04"
    },
    transportation: {
        label: "Transportation",
        value: "transportation",
        icon: Icons.Car,
        bgColor: "#b45309"
    },
    shopping: {
        label: "Shopping",
        value: "shopping",
        icon: Icons.ShoppingBag,
        bgColor: "#db2777"
    },
    entertainment: {
        label: "Entertainment",
        value: "entertainment",
        icon: Icons.FilmStrip,
        bgColor: "#0f766e"
    },
    dining: {
        label: "Dining",
        value: "dining",
        icon: Icons.ForkKnife,
        bgColor: "#be185d"
    },
    health: {
        label: "Health",
        value: "health",
        icon: Icons.Heart,
        bgColor: "#e21d48"
    },
    insurence: {
        label: "Insurence",
        value: "insurence",
        icon: Icons.ShieldCheck,
        bgColor: "#404040"
    },
    savings: {
        label: "Savings",
        value: "savings",
        icon: Icons.PiggyBank,
        bgColor: "#065F46"
    },
    clothings: {
        label: "Clothings",
        value: "clothings",
        icon: Icons.TShirt,
        bgColor: "#7c3aed"
    },
    personal: {
        label: "Personal",
        value: "personal",
        icon: Icons.User,
        bgColor: "#a21caf"
    },
    lendingmoney: {
        label: "Lending Money",
        value: "lendingmoney",
        icon: Icons.HandCoins,
        bgColor: "#16a34a"

    },
    phone: {
        label: "Phone",
        value: "phone",
        icon: Icons.DeviceMobile,
        bgColor: "#2563eb"

    },
    Others: {
        label: "Others",
        value: "Others",
        icon: Icons.DotsThreeOutline,
        bgColor: "#525252"
    },


};

export const incomeCatagory: CategoryType = {
    label: "Income",
    value: "income",
    icon: Icons.CurrencyDollarSimple,
    bgColor: "#16a34a"
};
export const transactionTypes = [
    { label: "Expense", value: "expense" },
    { label: "Income", value: "income" },
];