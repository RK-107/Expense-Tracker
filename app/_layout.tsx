import { StyleSheet, Text, View } from 'react-native'
import React, { Children } from 'react'
import { Stack } from 'expo-router'
import { AuthProvider } from '@/contexts/authContext'

const StackLayout = () => {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name='(modals)/profileModal' options={{
        presentation: "modal"
      }} />
      <Stack.Screen name='(modals)/walletModal' options={{
        presentation: "modal"
      }} />
      <Stack.Screen name='(modals)/transactionModal' options={{
        presentation: "modal",
        animation: "slide_from_bottom",
      }} />
      <Stack.Screen name='(modals)/searchModal' options={{
        presentation: "modal",
        animation: "slide_from_bottom",
      }} />
      <Stack.Screen name='(modals)/dailySpendingModal' options={{
        presentation: "modal",
        animation: "slide_from_bottom",
      }} />
    </Stack>



  )
}
export default function RootLayout() {
  return (
    <AuthProvider>
      <StackLayout />
    </AuthProvider>
  )
}



const styles = StyleSheet.create({})