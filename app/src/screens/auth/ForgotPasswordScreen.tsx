import React from "react";
import {
	View,
	StyleSheet,
	Image,
	Pressable,
	ScrollView,
	Animated,
} from "react-native";
import { Control } from "react-hook-form";
import { Mail, ArrowLeft } from "lucide-react-native";
import { colors } from "@/theme/colors";
import { Text } from "@/components/common/Text";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { ForgotPasswordSchema } from "@/lib/validation/auth";
import { AuthBackground } from "@/components/auth/AuthBackground";
import { AuthBottomSheet } from "@/components/auth/AuthBottomSheet";
import { AuthFloat } from "@/components/auth/AuthFloat";

export interface ForgotPasswordScreenProps {
	onSubmit: () => void;
	isLoading: boolean;
	control: Control<ForgotPasswordSchema>;
	onNavigateToLogin: () => void;
	onNavigateBack?: () => void;
}

export const ForgotPasswordScreen: React.FC<ForgotPasswordScreenProps> = ({
	onSubmit,
	isLoading,
	control,
	onNavigateToLogin,
	onNavigateBack,
}) => {
	const handleBack = onNavigateBack || onNavigateToLogin;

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
						{/* Top Back Navigation */}
						<Pressable
							style={styles.backButton}
							onPress={handleBack}
							hitSlop={12}
						>
							<ArrowLeft size={20} color={colors.textMain} />
							<Text style={styles.backText}>Back to login</Text>
						</Pressable>

						{/* Header */}
						<View style={styles.header}>
							<Text style={styles.title}>Forgot Your Password?</Text>
							<Text style={styles.subtitle}>
								Provide your email or Staff ID to get a reset code.
							</Text>
						</View>

						{/* Form Fields */}
						<View style={styles.form}>
							<AuthFloat delay={180} range={20}>
								<FormField<ForgotPasswordSchema>
									name="email"
									control={control}
									render={({ value, onChange, onBlur, error }) => (
										<Input
											label="Email or Staff ID"
											placeholder="example@gmail.com"
											value={value}
											onChangeText={onChange}
											onBlur={onBlur}
											error={error}
											leftIcon={<Mail size={18} color={colors.textSubtle} />}
											keyboardType="email-address"
											autoCapitalize="none"
										/>
									)}
								/>
							</AuthFloat>

							{/* Submit Button */}
							<View style={styles.submitContainer}>
								<AuthFloat delay={280} range={16}>
									<Button
										variant="primary"
										size="lg"
										isLoading={isLoading}
										onPress={onSubmit}
									>
										Send Code
									</Button>
								</AuthFloat>
							</View>
						</View>

						{/* Footer */}
						<View style={styles.footer}>
							<Text style={styles.footerText}>
								Remember Password?{" "}
								<Text style={styles.linkText} onPress={onNavigateToLogin}>
									Login to your account
								</Text>
							</Text>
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
		paddingBottom: 24,
	},
	container: {
		width: "100%",
		maxWidth: 400,
		alignSelf: "center",
	},
	backButton: {
		flexDirection: "row",
		alignItems: "center",
		marginBottom: 20,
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
		marginBottom: 28,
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
		marginBottom: 24,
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
	form: {
		marginBottom: 24,
	},
	submitContainer: {
		marginTop: 16,
	},
	footer: {
		alignItems: "center",
		marginTop: 16,
	},
	footerText: {
		fontSize: 13,
		color: colors.textMuted,
		textAlign: "center",
	},
	linkText: {
		color: colors.primary,
		fontSize: 13,
	},
});
