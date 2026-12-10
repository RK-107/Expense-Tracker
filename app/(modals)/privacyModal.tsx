import { ScrollView, StyleSheet, View } from 'react-native'
import React from 'react'
import ScreenWrapper from '@/components/ui/ScreenWrapper'
import Typo from '@/components/ui/Typo'
import Header from '@/components/Header'
import BackButton from '@/components/ui/BackButton'
import { colors, spacingX, spacingY } from '@/constants/Theme'
import { verticalScale } from '@/Utilites/Styles'

type policySectionType = {
  title: string;
  body?: string;
  points?: string[];
}

const PrivacyModal = () => {
  const policySections: policySectionType[] = [
    {
      title: "1. Introduction",
      body: "Welcome to Expense Tracker. We respect your privacy and are committed to protecting your personal and financial information. This Privacy Policy explains what information we collect, how we use it, and the choices you have. By using the app, you agree to the practices described here.",
    },
    {
      title: "2. Information We Collect",
      points: [
        "Account information: your name, email address and password when you register or sign in. Passwords are handled by our authentication provider and are never stored in readable form.",
        "Profile information: your profile picture, if you choose to upload one.",
        "Financial data you enter: wallets, balances, income and expense transactions, categories, notes, dates, recurring (auto) transactions and low balance alert settings.",
        "Device and usage information: limited technical data such as device type, OS version and crash logs, to keep the app stable and secure.",
        "Notifications: if you enable Low Balance Alert, the app may send notifications to your device. You can turn them off in your device settings.",
      ],
      body: "We do not collect your bank login details or card numbers, and we do not connect to your bank accounts.",
    },
    {
      title: "3. How We Use Your Information",
      points: [
        "Create and manage your account and authenticate you.",
        "Store and display your wallets, transactions and reports.",
        "Run recurring transactions and send low balance alerts you have set up.",
        "Generate PDF exports of your data at your request.",
        "Improve, maintain and secure the app, and fix bugs.",
        "Respond to your support requests.",
      ],
    },
    {
      title: "4. Third-Party Services",
      body: "We use trusted third-party services to operate the app. They process data only to deliver their services to us.",
      points: [
        "Google Firebase (Authentication and Cloud Firestore) for sign-in and for storing your data.",
        "Image hosting service [e.g. Cloudinary / Firebase Storage] for storing profile pictures.",
      ],
    },
    {
      title: "5. Data Sharing",
      body: "We do not sell, rent or trade your personal information. We only share information:",
      points: [
        "With the service providers listed above, as needed to run the app.",
        "If required by law, court order or a valid legal request.",
        "To protect the rights, safety and security of our users, the app or the public.",
      ],
    },
    {
      title: "6. Data Storage and Security",
      body: "Your data is stored on secure servers provided by Firebase. We use reasonable technical and organizational measures, including encrypted connections (HTTPS) and access controls, to protect your information. However, no method of transmission or storage is 100% secure, and we cannot guarantee absolute security.",
    },
    {
      title: "7. Data Retention",
      body: "We keep your information for as long as your account is active. If you delete your account, we will delete your personal data and financial records within a reasonable period, except where we must keep certain information to comply with legal obligations.",
    },
    {
      title: "8. Your Rights and Choices",
      points: [
        "View and update your name and profile picture through Edit Profile.",
        "Export your data as a PDF through Export PDF.",
        "Edit or delete any wallet, transaction or recurring entry you created.",
        "Disable notifications from your device settings.",
        "Request deletion of your account and all associated data by contacting us.",
      ],
    },
    {
      title: "9. Children's Privacy",
      body: "The app is not intended for children under the age of 13, and we do not knowingly collect personal information from them. If you believe a child has provided us with personal information, please contact us and we will delete it.",
    },
    {
      title: "10. Changes to This Policy",
      body: "We may update this Privacy Policy from time to time. When we do, we will change the \"Last updated\" date. Continued use of the app after changes means you accept the updated policy.",
    },
    {
      title: "11. Contact Us",
      body: "If you have any questions about this Privacy Policy or your data, please contact us.",
      points: [
        "Email: romjankhan0717@gmail.com",
        "Developers: Romjan Ali and Naeem Hasan",
      ],
    },
  ]

  return (
    <ScreenWrapper>
      <View style={styles.container}>
        {/* Header */}
        <Header
          title='Privacy Policy'
          leftIcon={<BackButton />}
          style={{ marginVertical: spacingY._10 }}
        />

        {/* Policy content */}
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Typo size={13} color={colors.neutral400}>
            Last updated: December 4, 2026
          </Typo>

          {policySections.map((section, index) => (
            <View key={index.toString()} style={styles.section}>
              <Typo size={18} fontWeight={"600"} color={colors.neutral100}>
                {section.title}
              </Typo>

              {section.body && (
                <Typo size={14} color={colors.neutral400} style={styles.bodyText}>
                  {section.body}
                </Typo>
              )}

              {section.points && section.points.map((point, pIndex) => (
                <View key={pIndex.toString()} style={styles.pointRow}>
                  <View style={styles.bullet} />
                  <Typo size={14} color={colors.neutral400} style={{ flex: 1 }}>
                    {point}
                  </Typo>
                </View>
              ))}
            </View>
          ))}
        </ScrollView>
      </View>
    </ScreenWrapper>
  )
}

export default PrivacyModal

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacingX._20,
  },
  content: {
    gap: spacingY._20,
    paddingTop: spacingY._10,
    paddingBottom: verticalScale(40),
  },
  section: {
    gap: spacingY._10,
  },
  bodyText: {
    lineHeight: verticalScale(22),
  },
  pointRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacingX._10,
  },
  bullet: {
    height: verticalScale(6),
    width: verticalScale(6),
    borderRadius: 100,
    backgroundColor: colors.neutral400,
    marginTop: verticalScale(8),
  },
})