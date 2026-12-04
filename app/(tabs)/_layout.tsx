import { StyleSheet, Text, View } from 'react-native'
import React from 'react'
import { Tabs } from 'expo-router'
import CustomTabs from '@/components/CustomTabs'
import useRecurringProcessor from '@/hooks/useRecurringProcessor'
import useLowBalanceWarning from '@/hooks/useLowBalanceWarning'

const _layout = () => {
  useLowBalanceWarning();
  useRecurringProcessor();
  return (
   <Tabs tabBar={(props)=> <CustomTabs{...props}/>} screenOptions={{headerShown:false}}>
    <Tabs.Screen name='index'/>
    <Tabs.Screen name='statistics'/>
    <Tabs.Screen name='wallet'/>
    <Tabs.Screen name='Profile'/>
   </Tabs>
  )
}

export default _layout

const styles = StyleSheet.create({})