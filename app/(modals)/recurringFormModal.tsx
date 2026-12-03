import { Alert, Platform, Pressable, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native'
import React, { useState } from 'react'
import Typo from '@/components/ui/Typo'
import { colors, radius, spacingX, spacingY } from '@/constants/Theme'
import { verticalScale } from '@/Utilites/Styles'
import ModalWrapper from '@/components/ModalWrapper'
import Header from '@/components/Header'
import BackButton from '@/components/ui/BackButton'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import { Dropdown } from 'react-native-element-dropdown'
import DateTimePicker from '@react-native-community/datetimepicker'
import { orderBy, where } from 'firebase/firestore'
import { useRouter } from 'expo-router'
import { useAuth } from '@/contexts/authContext'
import useFetchData from '@/hooks/useFetchData'
import { WalletType } from '@/types'
import { expenseCatagories } from '@/constants/data'
import {
    createRecurring,
    processRecurringTransactions,
    RecurringFrequency,
} from '@/service/recurringService'

const FREQUENCIES: { key: RecurringFrequency; label: string }[] = [
    { key: 'daily', label: 'Every day' },
    { key: 'monthly', label: 'Every month' },
]

const TYPES: { key: 'expense' | 'income'; label: string }[] = [
    { key: 'expense', label: 'Expense' },
    { key: 'income', label: 'Income' },
]

const RecurringFormModal = () => {
    const router = useRouter();
    const { user } = useAuth();

    const [type, setType] = useState<'expense' | 'income'>('expense');
    const [walletId, setWalletId] = useState('');
    const [category, setCategory] = useState('');
    const [amount, setAmount] = useState('');
    const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
    const [startDate, setStartDate] = useState(new Date());
    const [description, setDescription] = useState('');
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [loading, setLoading] = useState(false);

    const { data: wallets } = useFetchData<WalletType>("wallets", [
        where("uid", "==", user?.uid),
        orderBy("created", "desc"),
    ]);

    const onDateChange = (event: any, selectedDate?: Date) => {
        if (selectedDate) setStartDate(selectedDate);
        setShowDatePicker(Platform.OS === 'ios');
    };

    const onsubmit = async () => {
        const value = Number(amount);
        if (!walletId || !value || value <= 0 || (type === 'expense' && !category)) {
            Alert.alert("Auto Transaction", "Please fill all the required fields");
            return;
        }
        if (!user?.uid) return;

        setLoading(true);
        const res = await createRecurring({
            uid: user.uid,
            type,
            amount: value,
            category,
            description,
            walletId,
            frequency,
            startDate,
        });

        if (!res.success) {
            setLoading(false);
            Alert.alert("Auto Transaction", res.msg);
            return;
        }

        // If the start date is today, post it right away
        const run = await processRecurringTransactions(user.uid);
        setLoading(false);

        if (run.skipped > 0) {
            Alert.alert(
                "Auto Transaction",
                "Saved. The first run was skipped because the wallet balance is too low.",
                [{ text: "OK", onPress: () => router.back() }]
            );
        } else {
            router.back();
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
                    title='New Auto Transaction'
                    leftIcon={<BackButton />}
                    style={{ marginBottom: spacingY._10 }}
                />

                <ScrollView contentContainerStyle={styles.form} showsVerticalScrollIndicator={false}>
                    {/* Type */}
                    <View style={styles.inputContainer}>
                        <Typo color={colors.neutral200} size={16}>Type</Typo>
                        <View style={styles.chipRow}>
                            {TYPES.map((t) => (
                                <Chip
                                    key={t.key}
                                    label={t.label}
                                    selected={type === t.key}
                                    onPress={() => setType(t.key)}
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
                            placeholderStyle={styles.dropDownPlaceholder}
                            selectedTextStyle={styles.dropDownSelectedText}
                            iconStyle={styles.dropDownIcon}
                            data={wallets.map((wallet) => ({
                                label: `${wallet?.name} (${wallet?.amount}৳)`,
                                value: wallet?.id as string,
                            }))}
                            maxHeight={300}
                            labelField="label"
                            valueField="value"
                            itemTextStyle={styles.dropDownItemText}
                            itemContainerStyle={styles.dropDownItemContainer}
                            containerStyle={styles.dropDownListContainer}
                            placeholder={'Select Wallet'}
                            value={walletId}
                            onChange={(item) => setWalletId(item.value || '')}
                        />
                    </View>

                    {/* Category (expense only) */}
                    {type === 'expense' && (
                        <View style={styles.inputContainer}>
                            <Typo color={colors.neutral200} size={16}>Expense Catagory</Typo>
                            <Dropdown
                                style={styles.dropDownContainer}
                                activeColor={colors.neutral700}
                                placeholderStyle={styles.dropDownPlaceholder}
                                selectedTextStyle={styles.dropDownSelectedText}
                                iconStyle={styles.dropDownIcon}
                                data={Object.values(expenseCatagories)}
                                maxHeight={300}
                                labelField="label"
                                valueField="value"
                                itemTextStyle={styles.dropDownItemText}
                                itemContainerStyle={styles.dropDownItemContainer}
                                containerStyle={styles.dropDownListContainer}
                                placeholder={'Select Catagory'}
                                value={category}
                                onChange={(item) => setCategory(item.value || '')}
                            />
                        </View>
                    )}

                    {/* Amount */}
                    <View style={styles.inputContainer}>
                        <Typo color={colors.neutral200} size={16}>Amount (৳)</Typo>
                        <Input
                            value={amount}
                            keyboardType="numeric"
                            onChangeText={(value) => {
                                const cleaned = value.replace(/[^0-9.]/g, "");
                                const parts = cleaned.split(".");
                                setAmount(parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : cleaned);
                            }}
                        />
                    </View>

                    {/* Frequency */}
                    <View style={styles.inputContainer}>
                        <Typo color={colors.neutral200} size={16}>Repeat</Typo>
                        <View style={styles.chipRow}>
                            {FREQUENCIES.map((f) => (
                                <Chip
                                    key={f.key}
                                    label={f.label}
                                    selected={frequency === f.key}
                                    onPress={() => setFrequency(f.key)}
                                />
                            ))}
                        </View>
                    </View>

                    {/* Start date */}
                    <View style={styles.inputContainer}>
                        <Typo color={colors.neutral200} size={16}>Start date</Typo>
                        {!showDatePicker && (
                            <Pressable style={styles.dateInput} onPress={() => setShowDatePicker(true)}>
                                <Typo size={14}>{startDate.toLocaleDateString()}</Typo>
                            </Pressable>
                        )}
                        {showDatePicker && (
                            <View>
                                <DateTimePicker
                                    value={startDate}
                                    themeVariant='dark'
                                    textColor={colors.white}
                                    mode='date'
                                    minimumDate={new Date()}
                                    display={Platform.OS === 'ios' ? "spinner" : "default"}
                                    onChange={onDateChange}
                                />
                                {Platform.OS === 'ios' && (
                                    <TouchableOpacity
                                        style={styles.datePickerButton}
                                        onPress={() => setShowDatePicker(false)}
                                    >
                                        <Typo size={15} fontWeight={'500'}>Ok</Typo>
                                    </TouchableOpacity>
                                )}
                            </View>
                        )}
                        {frequency === 'monthly' && startDate.getDate() > 28 && (
                            <Typo size={12} color={colors.neutral400}>
                                In shorter months this will run on the last day of the month.
                            </Typo>
                        )}
                    </View>

                    {/* Description */}
                    <View style={styles.inputContainer}>
                        <View style={styles.flexRow}>
                            <Typo color={colors.neutral200} size={16}>Description</Typo>
                            <Typo color={colors.neutral500} size={14}>(Optional)</Typo>
                        </View>
                        <Input
                            value={description}
                            onChangeText={setDescription}
                            placeholder='e.g. House rent'
                        />
                    </View>

                    {type === 'expense' && (
                        <Typo size={13} color={colors.neutral400}>
                            If the wallet balance is lower than the amount on the due date, that run is skipped and no transaction is created.
                        </Typo>
                    )}
                </ScrollView>
            </View>

            <View style={styles.footer}>
                <Button onPress={onsubmit} loading={loading} style={{ flex: 1 }}>
                    <Typo color={colors.black} fontWeight={"700"} size={18}>
                        Save
                    </Typo>
                </Button>
            </View>
        </ModalWrapper>
    )
}

export default RecurringFormModal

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
    inputContainer: {
        gap: spacingX._10,
    },
    flexRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: spacingX._5,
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
    dateInput: {
        flexDirection: "row",
        height: verticalScale(54),
        alignItems: "center",
        borderWidth: 1,
        borderColor: colors.neutral300,
        borderRadius: radius._17,
        borderCurve: "continuous",
        paddingHorizontal: spacingX._15,
    },
    datePickerButton: {
        backgroundColor: colors.neutral700,
        alignSelf: "flex-end",
        padding: spacingY._7,
        marginRight: spacingX._7,
        paddingHorizontal: spacingX._15,
        borderRadius: radius._10,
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
    dropDownPlaceholder: {
        color: colors.white,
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