import { Alert, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import { useRouter } from 'expo-router'
import * as Icons from 'phosphor-react-native'
import ScreenWrapper from '@/components/ui/ScreenWrapper'
import Typo from '@/components/ui/Typo'
import BackButton from '@/components/ui/BackButton'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import { colors, radius, spacingX, spacingY } from '@/constants/Theme'
import { verticalScale } from '@/Utilites/Styles'
import { sendPasswordReset } from '@/service/passwordResetService'

const RESEND_SECONDS = 30;

const ForgotPassword = () => {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [sent, setSent] = useState(false);
    const [cooldown, setCooldown] = useState(0);

    // Counts down the "Resend" timer, one second at a time
    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
        return () => clearTimeout(timer);
    }, [cooldown]);

    const handleSend = async () => {
        const value = email.trim();
        if (!value) {
            Alert.alert('Forgot Password', 'Please enter your email');
            return;
        }
        if (!/^\S+@\S+\.\S+$/.test(value)) {
            Alert.alert('Forgot Password', 'Please enter a valid email address');
            return;
        }

        setIsLoading(true);
        const res = await sendPasswordReset(value);
        setIsLoading(false);

        if (res.success) {
            setSent(true);
            setCooldown(RESEND_SECONDS);
        } else {
            Alert.alert('Forgot Password', res.msg);
        }
    };

    return (
        <ScreenWrapper>
            <View style={styles.container}>
                <BackButton iconSize={28} />

                {!sent ? (
                    <>
                        <View style={{ gap: 5, marginTop: spacingY._20 }}>
                            <Typo size={30} fontWeight={"800"}>
                                Forgot
                            </Typo>
                            <Typo size={30} fontWeight={"800"}>
                                Password?
                            </Typo>
                        </View>

                        <View style={styles.form}>
                            <Typo size={16} color={colors.textLighter}>
                                No worries. Enter the email you signed up with and we will send you a link to reset your password.
                            </Typo>

                            <Input
                                placeholder='Enter Your Email'
                                value={email}
                                onChangeText={setEmail}
                                keyboardType='email-address'
                                autoCapitalize='none'
                                autoCorrect={false}
                                icon={<Icons.At size={verticalScale(26)}
                                    color={colors.neutral300}
                                    weight='fill' />}
                            />

                            <Button loading={isLoading} onPress={handleSend}>
                                <Typo fontWeight={'700'} color={colors.black} size={21}>
                                    Send Reset Link
                                </Typo>
                            </Button>
                        </View>

                        <View style={styles.footer}>
                            <Typo size={15}>
                                Remembered your password?
                            </Typo>
                            <Pressable onPress={() => router.navigate('/(auth)/Login')}>
                                <Typo size={15} fontWeight={'700'} color={colors.primary}>
                                    Login
                                </Typo>
                            </Pressable>
                        </View>
                    </>
                ) : (
                    <>
                        {/* Success state */}
                        <View style={styles.successBox}>
                            <View style={styles.successIcon}>
                                <Icons.EnvelopeSimple
                                    size={verticalScale(44)}
                                    weight='fill'
                                    color={colors.primary}
                                />
                            </View>

                            <Typo size={26} fontWeight={"800"} style={{ textAlign: 'center' }}>
                                Check your email
                            </Typo>
                            <Typo size={15} color={colors.textLighter} style={{ textAlign: 'center' }}>
                                If an account exists for
                            </Typo>
                            <Typo size={16} fontWeight={'700'} color={colors.primary} style={{ textAlign: 'center' }}>
                                {email.trim()}
                            </Typo>
                            <Typo size={15} color={colors.textLighter} style={{ textAlign: 'center' }}>
                                we have sent a link to reset your password. If you can't see it, check your spam folder.
                            </Typo>
                        </View>

                        <View style={styles.form}>
                            <Button onPress={() => router.navigate('/(auth)/Login')}>
                                <Typo fontWeight={'700'} color={colors.black} size={21}>
                                    Back to Login
                                </Typo>
                            </Button>

                            <View style={styles.resendRow}>
                                {cooldown > 0 ? (
                                    <Typo size={14} color={colors.neutral400}>
                                        Resend email in {cooldown}s
                                    </Typo>
                                ) : isLoading ? (
                                    <Typo size={14} color={colors.neutral400}>Sending...</Typo>
                                ) : (
                                    <TouchableOpacity onPress={handleSend}>
                                        <Typo size={14} fontWeight={'700'} color={colors.primary}>
                                            Resend email
                                        </Typo>
                                    </TouchableOpacity>
                                )}
                                <Typo size={14} color={colors.neutral500}>|</Typo>
                                <TouchableOpacity onPress={() => { setSent(false); setCooldown(0); }}>
                                    <Typo size={14} fontWeight={'600'} color={colors.neutral200}>
                                        Use a different email
                                    </Typo>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </>
                )}
            </View>
        </ScreenWrapper>
    )
}

export default ForgotPassword

const styles = StyleSheet.create({
    container: {
        flex: 1,
        gap: spacingY._30,
        paddingHorizontal: spacingX._20,
    },
    form: {
        gap: spacingY._20,
    },
    footer: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 5,
    },
    successBox: {
        alignItems: 'center',
        gap: spacingY._10,
        marginTop: spacingY._20,
    },
    successIcon: {
        height: verticalScale(90),
        width: verticalScale(90),
        borderRadius: 100,
        backgroundColor: colors.neutral800,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacingY._10,
        borderWidth: 1,
        borderColor: colors.neutral700,
    },
    resendRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: spacingX._10,
    },
})