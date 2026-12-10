import { StyleSheet } from 'react-native'
import React from 'react'
import { useRouter } from 'expo-router'
import * as Icons from 'phosphor-react-native'
import Button from '@/components/ui/Button'
import { colors } from '@/constants/Theme'
import { scale, verticalScale } from '@/Utilites/Styles'

// Floating button for the Statistics screen.
// Opens the Daily Spending screen.
const DailySpendingButton = () => {
    const router = useRouter();

    return (
        <Button
            style={styles.floatingButton}
            onPress={() => router.push('/(modals)/dailySpendingModal' as any)}
        >
            <Icons.CalendarDots
                color={colors.black}
                weight='bold'
                size={verticalScale(28)}
            />
        </Button>
    )
}

export default DailySpendingButton

const styles = StyleSheet.create({
    floatingButton: {
        height: verticalScale(50),
        width: verticalScale(50),
        borderRadius: 100,
        position: "absolute",
        bottom: verticalScale(30),
        right: scale(20),
    },
})