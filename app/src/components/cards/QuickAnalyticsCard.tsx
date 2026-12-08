import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { ChevronRight, TrendingUp, GraduationCap } from "lucide-react-native";
import { colors } from "@/theme/colors";
import { Text } from "@/components/common/Text";
import { HoldRateRing } from "@/components/common/HoldRateRing";
import { AnalyticsSummary } from "@/types";

const EXAM_PURPLE = "#7C3AED";
const EXAM_SHADOW = "#8B5CF6";

export interface ExamStats {
	written: number;
	total: number;
}

export interface QuickAnalyticsCardProps {
	summary?: AnalyticsSummary;
	onPress: () => void;
	isExamPeriod?: boolean;
	examStats?: ExamStats;
}

export const QuickAnalyticsCard: React.FC<QuickAnalyticsCardProps> = ({
	summary,
	onPress,
	isExamPeriod = false,
	examStats,
}) => {
	const holdRate = summary?.holdRatePercentage ?? 83.3;
	const heldCount = summary?.heldCount ?? 10;
	const totalSessions = summary?.totalSessions ?? 12;

	if (isExamPeriod) {
		const written = examStats?.written ?? 0;
		const total = examStats?.total ?? 0;
		const pct = total > 0 ? Math.round((written / total) * 100) : 0;

		return (
			<Pressable style={[styles.card, styles.examPeriodCard]} onPress={onPress}>
				<View style={styles.content}>
					<View style={styles.tagRow}>
						<GraduationCap size={14} color="rgba(255,255,255,0.9)" />
						<Text style={styles.tagText}>Exam Period</Text>
					</View>
					<Text style={styles.headline}>
						{written} of {total} written
					</Text>
					<Text style={styles.subtext}>
						{total - written} exam{total - written !== 1 ? "s" : ""} remaining
					</Text>
					<View style={styles.actionRow}>
						<Text style={styles.actionText}>View Analytics</Text>
						<ChevronRight size={14} color="#ffffff" />
					</View>
				</View>
				<View style={styles.ringWrapper}>
					<HoldRateRing
						percentage={pct}
						size={74}
						strokeWidth={7}
						color="#ffffff"
						bgStrokeColor="rgba(255,255,255,0.25)"
						textColor="#ffffff"
					/>
				</View>
			</Pressable>
		);
	}

	return (
		<Pressable style={styles.card} onPress={onPress}>
			{/* Left content */}
			<View style={styles.content}>
				<View style={styles.tagRow}>
					<TrendingUp size={14} color="rgba(255,255,255,0.9)" />
					<Text style={styles.tagText}>Lecture Hold Rate</Text>
				</View>
				<Text style={styles.headline}>{Math.round(holdRate)}% Hold Rate</Text>
				<Text style={styles.subtext}>
					{heldCount} of {totalSessions} scheduled lectures held
				</Text>
				<View style={styles.actionRow}>
					<Text style={styles.actionText}>View Detailed Analytics</Text>
					<ChevronRight size={14} color="#ffffff" />
				</View>
			</View>

			{/* Right side ring */}
			<View style={styles.ringWrapper}>
				<HoldRateRing
					percentage={holdRate}
					size={74}
					strokeWidth={7}
					color="#ffffff"
					bgStrokeColor="rgba(255,255,255,0.25)"
					textColor="#ffffff"
				/>
			</View>
		</Pressable>
	);
};

const styles = StyleSheet.create({
	card: {
		backgroundColor: colors.primary,
		borderRadius: 20,
		padding: 16,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		marginBottom: 16,
		shadowColor: colors.primary,
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.25,
		shadowRadius: 8,
		elevation: 4,
	},
	examPeriodCard: {
		backgroundColor: EXAM_PURPLE,
		shadowColor: EXAM_SHADOW,
	},
	content: {
		flex: 1,
		paddingRight: 12,
	},
	tagRow: {
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
		marginBottom: 4,
	},
	tagText: {
		fontSize: 11,
		fontWeight: "700",
		color: "rgba(255,255,255,0.9)",
		textTransform: "uppercase",
		letterSpacing: 0.6,
	},
	headline: {
		fontSize: 20,
		fontWeight: "800",
		color: "#ffffff",
		marginBottom: 2,
	},
	subtext: {
		fontSize: 12,
		color: "rgba(255,255,255,0.85)",
		fontWeight: "500",
		marginBottom: 10,
	},
	actionRow: {
		flexDirection: "row",
		alignItems: "center",
		gap: 4,
	},
	actionText: {
		fontSize: 12,
		fontWeight: "700",
		color: "#ffffff",
	},
	ringWrapper: {
		alignItems: "center",
		justifyContent: "center",
	},
});
