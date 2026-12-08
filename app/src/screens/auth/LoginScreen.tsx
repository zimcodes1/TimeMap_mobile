import React, { useEffect, useRef, useState } from "react";
import {
	View,
	StyleSheet,
	Image,
	Pressable,
	ScrollView,
	Animated,
	Easing,
} from "react-native";
import { Control } from "react-hook-form";
import {
	Lock,
	Eye,
	EyeOff,
	GraduationCap,
	Briefcase,
	ArrowLeft,
} from "lucide-react-native";
import { colors } from "@/theme/colors";
import { Text } from "@/components/common/Text";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { LoginSchema } from "@/lib/validation/auth";
import { AuthBackground } from "@/components/auth/AuthBackground";
import { AuthBottomSheet } from "@/components/auth/AuthBottomSheet";
import { AuthFloat } from "@/components/auth/AuthFloat";

export type LoginRoleTab = "staff" | "student";

export interface LoginScreenProps {
	onSubmit: () => void;
	isLoading: boolean;
	control: Control<LoginSchema>;
	activeTab: LoginRoleTab;
	onTabChange: (tab: LoginRoleTab) => void;
	onNavigateToForgotPassword: () => void;
	onNavigateToRegister: () => void;
	onNavigateBack?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
	onSubmit,
	isLoading,
	control,
	activeTab,
	onTabChange,
	onNavigateToForgotPassword,
	onNavigateToRegister,
	onNavigateBack,
}) => {
	const [showPassword, setShowPassword] = useState(false);
	const [tabBarWidth, setTabBarWidth] = useState(0);

	// Exact pill width: (containerWidth - 2px border - 8px horizontal padding) / 2
	const tabPillWidth = tabBarWidth > 10 ? (tabBarWidth - 10) / 2 : 0;

	// Animated pill that slides between the student / staff tabs
	const tabPillX = useRef(new Animated.Value(0)).current;
	useEffect(() => {
		if (tabPillWidth <= 0) return;
		Animated.timing(tabPillX, {
			toValue: activeTab === "student" ? 0 : tabPillWidth,
			duration: 280,
			easing: Easing.out(Easing.cubic),
			useNativeDriver: true,
		}).start();
	}, [activeTab, tabPillWidth, tabPillX]);

	const isStudent = activeTab === "student";

	return (
		<View style={styles.root}>
			<AuthBackground />

			<AuthBottomSheet visible={true}>
				<ScrollView
					style={styles.scroll}
					contentContainerStyle={styles.scrollContent}
					keyboardShouldPersistTaps="handled"
					showsVerticalScrollIndicator={false}
				>
						{/* Top back navigation */}
						{onNavigateBack && (
							<Pressable
								style={styles.backButton}
								onPress={onNavigateBack}
								hitSlop={12}
							>
								<ArrowLeft size={20} color={colors.textMain} />
								<Text style={styles.backText}>Back</Text>
							</Pressable>
						)}

						{/* Header */}
						<View style={styles.header}>
							<Text style={styles.title}>Welcome back</Text>
							<Text style={styles.subtitle}>
								{isStudent
									? "Sign in to access your student timetable"
									: "Sign in to your lecturer account"}
							</Text>
						</View>

						{/* Tab switcher with sliding active pill */}
						<View
							style={styles.tabContainer}
							onLayout={(e) => setTabBarWidth(e.nativeEvent.layout.width)}
						>
							{tabPillWidth > 0 && (
								<Animated.View
									style={[
										styles.tabPill,
										{
											width: tabPillWidth,
											transform: [{ translateX: tabPillX }],
										},
									]}
								/>
							)}
							<Pressable
								style={styles.tabButton}
								onPress={() => onTabChange("student")}
							>
								<GraduationCap
									size={17}
									color={
										isStudent ? colors.primaryForeground : colors.textMuted
									}
									style={styles.tabIcon}
								/>
								<Text
									style={[styles.tabText, isStudent && styles.activeTabText]}
								>
									Student
								</Text>
							</Pressable>
							<Pressable
								style={styles.tabButton}
								onPress={() => onTabChange("staff")}
							>
								<Briefcase
									size={16}
									color={
										!isStudent ? colors.primaryForeground : colors.textMuted
									}
									style={styles.tabIcon}
								/>
								<Text
									style={[styles.tabText, !isStudent && styles.activeTabText]}
								>
									Staff
								</Text>
							</Pressable>
						</View>

						{/* Form fields */}
						<View style={styles.form}>
							<AuthFloat delay={180} range={20}>
								<FormField<LoginSchema>
									name="id"
									control={control}
									render={({ value, onChange, onBlur, error }) => (
										<Input
											label={isStudent ? "Matric Number" : "Staff ID"}
											placeholder={
												isStudent ? "e.g. FT24DAT0001" : "e.g. STAFF0002"
											}
											value={value}
											onChangeText={onChange}
											onBlur={onBlur}
											error={error}
											leftIcon={
												isStudent ? (
													<GraduationCap size={18} color={colors.textSubtle} />
												) : (
													<Briefcase size={18} color={colors.textSubtle} />
												)
											}
											autoCapitalize={isStudent ? "characters" : "none"}
										/>
									)}
								/>
							</AuthFloat>

							<AuthFloat delay={280} range={20}>
								<FormField<LoginSchema>
									name="password"
									control={control}
									render={({ value, onChange, onBlur, error }) => (
										<Input
											label="Password"
											placeholder="••••••••"
											secureTextEntry={!showPassword}
											value={value}
											onChangeText={onChange}
											onBlur={onBlur}
											error={error}
											leftIcon={<Lock size={18} color={colors.textSubtle} />}
											rightIcon={
												<Pressable
													onPress={() => setShowPassword((prev) => !prev)}
													hitSlop={8}
												>
													{showPassword ? (
														<EyeOff size={18} color={colors.textMuted} />
													) : (
														<Eye size={18} color={colors.textMuted} />
													)}
												</Pressable>
											}
											autoCapitalize="none"
										/>
									)}
								/>
							</AuthFloat>

							{/* Forgot Password Link */}
							<View style={styles.forgotRow}>
								<Pressable onPress={onNavigateToForgotPassword} hitSlop={8}>
									<Text style={styles.forgotText}>Forgot password?</Text>
								</Pressable>
							</View>

							{/* Submit Button */}
							<View style={styles.submitContainer}>
								<AuthFloat delay={360} range={16}>
									<Button
										variant="primary"
										size="lg"
										isLoading={isLoading}
										onPress={onSubmit}
									>
										Sign in
									</Button>
								</AuthFloat>
							</View>
						</View>

						{/* Footer */}
						<View style={styles.footer}>
							{isStudent ? (
								<View style={styles.footerRow}>
									<Text style={styles.footerText}>
										{"Don't have an account? "}
									</Text>
									<Pressable onPress={onNavigateToRegister} hitSlop={8}>
										<Text style={styles.contactText}>Create account</Text>
									</Pressable>
								</View>
							) : (
								<Text style={styles.footerText}>
									{"Don't have an account? "}
									<Text style={styles.contactText}>Contact admin</Text>
								</Text>
							)}
						</View>
					</ScrollView>
			</AuthBottomSheet>
		</View>
	);
};

const styles = StyleSheet.create({
	root: {
		flex: 1,
		backgroundColor: colors.primary,
	},
	scroll: {
		flexShrink: 1,
	},
	scrollContent: {
		paddingHorizontal: 10,
		paddingTop: 24,
		paddingBottom: 16,
	},
	backButton: {
		flexDirection: "row",
		alignItems: "center",
		marginBottom: 16,
		paddingVertical: 6,
		alignSelf: "flex-start",
	},
	backText: {
		fontSize: 14,
		fontWeight: "500",
		color: colors.textMain,
		marginLeft: 8,
	},
	brandRow: {
		flexDirection: "row",
		alignItems: "center",
		marginBottom: 22,
	},
	logo: {
		width: 28,
		height: 28,
		marginRight: 10,
	},
	brandName: {
		fontSize: 15,
		fontWeight: "600",
		color: colors.textMain,
	},
	header: {
		marginBottom: 20,
	},
	title: {
		fontSize: 20,
		fontWeight: "700",
		color: colors.textMain,
		marginBottom: 4,
	},
	subtitle: {
		fontSize: 15,
		color: colors.textMuted,
	},
	tabContainer: {
		flexDirection: "row",
		backgroundColor: colors.surface,
		borderRadius: 18,
		padding: 4,
		marginBottom: 24,
		borderWidth: 1,
		borderColor: colors.border,
		width: "100%",
	},
	tabPill: {
		position: "absolute",
		top: 4,
		bottom: 4,
		left: 4,
		backgroundColor: colors.primary,
		borderRadius: 14,
	},
	tabButton: {
		flex: 1,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		paddingVertical: 10,
		borderRadius: 15,
	},
	tabIcon: {
		marginRight: 6,
	},
	tabText: {
		fontSize: 14,
		fontWeight: "600",
		color: colors.textMuted,
	},
	activeTabText: {
		color: colors.primaryForeground,
		fontWeight: "700",
	},
	form: {
		marginBottom: 24,
	},
	forgotRow: {
		alignItems: "flex-end",
		marginTop: 6,
		marginBottom: 20,
	},
	forgotText: {
		fontSize: 13,
		fontWeight: "600",
		color: colors.primary,
	},
	submitContainer: {
		marginTop: 4,
	},
	footer: {
		alignItems: "center",
		marginTop: 16,
	},
	footerRow: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
	},
	footerText: {
		fontSize: 13,
		color: colors.textMuted,
		textAlign: "center",
	},
	contactText: {
		color: colors.primary,
		fontSize: 13,
	},
});
