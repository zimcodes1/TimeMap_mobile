import React, { useRef, useEffect } from "react";
import { View, StyleSheet, RefreshControl, ScrollView, Animated, Easing } from "react-native";
import { colors } from "@/theme/colors";
import { Text } from "@/components/common/Text";
import { Session } from "@/types";
import { SessionCard } from "@/components/cards/SessionCard";
import { EmptyStateView } from "@/components/common/EmptyStateView";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const MONTH_NAMES = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
];

function groupByDate(sessions: Session[]): Record<string, Session[]> {
	return sessions.reduce<Record<string, Session[]>>((acc, s) => {
		if (!acc[s.date]) acc[s.date] = [];
		acc[s.date].push(s);
		return acc;
	}, {});
}

function formatDateHeading(dateStr: string): string {
	const d = new Date(dateStr + "T00:00:00");
	const today = new Date();
	const tomorrow = new Date(today);
	tomorrow.setDate(today.getDate() + 1);
	const yesterday = new Date(today);
	yesterday.setDate(today.getDate() - 1);

	const same = (a: Date, b: Date) =>
		a.getDate() === b.getDate() &&
		a.getMonth() === b.getMonth() &&
		a.getFullYear() === b.getFullYear();

	if (same(d, today)) return "Today";
	if (same(d, tomorrow)) return "Tomorrow";
	if (same(d, yesterday)) return "Yesterday";
	return `${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
}

// ─── Props ────────────────────────────────────────────────────────────────────

export interface ScheduleAgendaListProps {
	sessions: Session[];
	isLoading?: boolean;
	isError?: boolean;
	onRefresh?: () => void;
	isRefreshing?: boolean;
	onSessionPress?: (session: Session) => void;
	onSessionMorePress?: (session: Session) => void;
	emptyMessage?: string;
}

// ─── Animated session card ─────────────────────────────────────────────────────────

interface AnimatedSessionCardProps {
	session: Session;
	delay: number;
	onPress?: () => void;
	onMorePress?: () => void;
	isHighlighted?: boolean;
}

const AnimatedSessionCard: React.FC<AnimatedSessionCardProps> = ({
	session,
	delay,
	onPress,
	onMorePress,
	isHighlighted,
}) => {
	const anim = useRef(new Animated.Value(0)).current;
	useEffect(() => {
		Animated.timing(anim, {
			toValue: 1,
			duration: 380,
			delay,
			easing: Easing.out(Easing.cubic),
			useNativeDriver: true,
		}).start();
	}, [anim, delay]);
	return (
		<Animated.View
			style={{
				opacity: anim,
				transform: [{
					translateY: anim.interpolate({
						inputRange: [0, 1],
						outputRange: [16, 0],
					}),
				}],
			}}
		>
			<SessionCard
				session={session}
				onPress={onPress}
				onMorePress={onMorePress}
				isHighlighted={isHighlighted}
			/>
		</Animated.View>
	);
};

// ─── Component ────────────────────────────────────────────────────────────────

export const ScheduleAgendaList: React.FC<ScheduleAgendaListProps> = ({
	sessions,
	isLoading = false,
	isError = false,
	onRefresh,
	isRefreshing = false,
	onSessionPress,
	onSessionMorePress,
	emptyMessage = "No sessions for this day.",
}) => {
	if (isLoading) {
		return (
			<ScrollView
				contentContainerStyle={styles.scrollContentEmpty}
				refreshControl={
					onRefresh ? (
						<RefreshControl
							refreshing={isRefreshing}
							onRefresh={onRefresh}
							tintColor={colors.primary}
							colors={[colors.primary]}
						/>
					) : undefined
				}
			>
				<EmptyStateView variant="loading" />
			</ScrollView>
		);
	}

	if (isError) {
		return (
			<ScrollView
				contentContainerStyle={styles.scrollContentEmpty}
				refreshControl={
					onRefresh ? (
						<RefreshControl
							refreshing={isRefreshing}
							onRefresh={onRefresh}
							tintColor={colors.primary}
							colors={[colors.primary]}
						/>
					) : undefined
				}
			>
				<EmptyStateView variant="error" onRetry={onRefresh} />
			</ScrollView>
		);
	}

	const sorted = [...sessions].sort((a, b) =>
		`${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`),
	);

	const grouped = groupByDate(sorted);
	const dateKeys = Object.keys(grouped).sort();

	if (dateKeys.length === 0) {
		return (
			<ScrollView
				contentContainerStyle={styles.scrollContentEmpty}
				refreshControl={
					onRefresh ? (
						<RefreshControl
							refreshing={isRefreshing}
							onRefresh={onRefresh}
							tintColor={colors.primary}
							colors={[colors.primary]}
						/>
					) : undefined
				}
			>
				<EmptyStateView variant="empty_schedule" subtitle={emptyMessage} />
			</ScrollView>
		);
	}

	return (
		<ScrollView
			showsVerticalScrollIndicator={false}
			refreshControl={
				onRefresh ? (
					<RefreshControl
						refreshing={isRefreshing}
						onRefresh={onRefresh}
						tintColor={colors.primary}
						colors={[colors.primary]}
					/>
				) : undefined
			}
			contentContainerStyle={styles.scrollContent}
		>
			{(() => {
				let globalIndex = 0;
				return dateKeys.map((dateKey) => (
					<View key={dateKey} style={styles.group}>
						{/* Date heading */}
						<View style={styles.dateHeading}>
							<View style={styles.dateLine} />
							<Text style={styles.dateLabel}>{formatDateHeading(dateKey)}</Text>
							<View style={styles.dateLine} />
						</View>

						{/* Session cards */}
						{grouped[dateKey].map((session) => {
							const delay = Math.min(globalIndex++ * 60, 360);
							return (
								<AnimatedSessionCard
									key={session.id}
									session={session}
									delay={delay}
									onPress={() => onSessionPress?.(session)}
									onMorePress={
										onSessionMorePress
											? () => onSessionMorePress(session)
											: undefined
									}
									isHighlighted={
										session.status === "scheduled" &&
										session.date === new Date().toISOString().split("T")[0]
									}
								/>
							);
						})}
					</View>
				));
			})()}
		</ScrollView>
	);
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
	scrollContent: {
		paddingBottom: 24,
	},
	scrollContentEmpty: {
		flexGrow: 1,
		justifyContent: "center",
		paddingBottom: 24,
	},
	centreState: {
		flex: 1,
		alignItems: "center",
		justifyContent: "center",
		paddingTop: 60,
		gap: 10,
	},
	stateText: {
		fontSize: 15,
		color: colors.textMuted,
		fontWeight: "600",
		textAlign: "center",
	},
	stateSubtext: {
		fontSize: 13,
		color: colors.textSubtle,
		textAlign: "center",
	},
	group: {
		marginBottom: 4,
	},
	dateHeading: {
		flexDirection: "row",
		alignItems: "center",
		marginVertical: 14,
		gap: 10,
	},
	dateLine: {
		flex: 1,
		backgroundColor: colors.border,
	},
	dateLabel: {
		fontSize: 12,
		fontWeight: "700",
		color: colors.textSubtle,
		textTransform: "uppercase",
		letterSpacing: 0.8,
	},
});
