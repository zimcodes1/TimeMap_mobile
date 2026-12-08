import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import {
	MapPin,
	Clock,
	MoreVertical,
	User,
	GraduationCap,
} from "lucide-react-native";
import { colors } from "@/theme/colors";
import { Text } from "@/components/common/Text";
import { Badge } from "@/components/ui/Badge";
import { Session, SessionStatus } from "@/types";
import { useAuth } from "@/context/AuthContext";

// ─── Status config ────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
	SessionStatus,
	{
		label: string;
		variant: "primary" | "secondary" | "warning" | "danger" | "info";
	}
> = {
	scheduled: { label: "Scheduled", variant: "primary" },
	shifted: { label: "Shifted", variant: "warning" },
	postponed: { label: "Postponed", variant: "info" },
	cancelled: { label: "Cancelled", variant: "danger" },
	held: { label: "Held", variant: "primary" },
	not_held: { label: "Not Held", variant: "danger" },
};

// ─── Props ────────────────────────────────────────────────────────────────────

export interface SessionCardProps {
	session: Session;
	onPress?: () => void;
	onMorePress?: () => void;
	/** Highlight the card with a green left accent (e.g. current/upcoming session) */
	isHighlighted?: boolean;
	/** Explicit override for lecturer role. If omitted, resolved from useAuth() */
	isLecturer?: boolean;
	/** Explicit override for class rep role. If omitted, resolved from useAuth() */
	isClassRep?: boolean;
}

// ─── Component ────────────────────────────────────────────────────────────────

export const SessionCard: React.FC<SessionCardProps> = ({
	session,
	onPress,
	onMorePress,
	isHighlighted = false,
	isLecturer,
	isClassRep,
}) => {
	const { user } = useAuth();
	const effectiveIsClassRep =
		isClassRep ?? Boolean(user?.isClassRep || user?.role === "class_rep");
	const { label, variant } = STATUS_CONFIG[session.status];
	const lecturerNames = session.lecturers.map((l) => l.name).join(", ");

	const isPast = React.useMemo(() => {
		try {
			if (!session.date || !session.endTime) return false;
			const [year, month, day] = session.date.split("-").map(Number);
			const [endH, endM] = session.endTime.split(":").map(Number);
			if (!year || !month || !day || isNaN(endH)) return false;
			const endDt = new Date(year, month - 1, day, endH, endM || 0, 0);
			return endDt.getTime() < Date.now();
		} catch {
			return false;
		}
	}, [session.date, session.endTime]);

	const isOngoing = React.useMemo(() => {
		try {
			if (!session.date || !session.startTime || !session.endTime) return false;
			if (session.status === "cancelled") return false;
			const [year, month, day] = session.date.split("-").map(Number);
			const [startH, startM] = session.startTime.split(":").map(Number);
			const [endH, endM] = session.endTime.split(":").map(Number);
			if (!year || !month || !day || isNaN(startH) || isNaN(endH)) return false;
			const now = Date.now();
			const startDt = new Date(
				year,
				month - 1,
				day,
				startH,
				startM || 0,
				0,
			).getTime();
			const endDt = new Date(
				year,
				month - 1,
				day,
				endH,
				endM || 0,
				0,
			).getTime();
			return now >= startDt && now <= endDt;
		} catch {
			return false;
		}
	}, [session.date, session.startTime, session.endTime, session.status]);

	const isExam = Boolean(session.isExam);
	const showAccent = isExam || isOngoing || isPast || isHighlighted;

	const accentColor = isExam
		? isOngoing
			? colors.warning
			: isPast
				? colors.textSubtle
				: "#8B5CF6"
		: isOngoing
			? colors.warning
			: isPast
				? colors.textSubtle
				: colors.primary;

	const cardBorderColor = isExam
		? isOngoing
			? "rgba(245, 158, 11, 0.65)"
			: isPast
				? colors.border
				: "rgba(139, 92, 246, 0.45)"
		: isOngoing
			? "rgba(245, 158, 11, 0.5)"
			: isPast
				? colors.border
				: isHighlighted
					? colors.primary
					: colors.border;

	return (
		<Pressable
			onPress={onPress}
			style={({ pressed }) => [
				styles.card,
				{ borderColor: cardBorderColor },
				isExam && isPast && styles.pastExamCard,
				pressed && styles.pressed,
			]}
		>
			{/* Left accent bar */}
			{showAccent ? (
				<View style={[styles.accentBar, { backgroundColor: accentColor }]} />
			) : null}

			<View style={styles.body}>
				{/* Top row — course code + badge + overflow */}
				<View style={styles.topRow}>
					<View style={styles.courseInfo}>
						<Text style={styles.courseCode}>{session.course.code}</Text>
						{isExam ? (
							<>
								<Badge
									variant={isPast ? "secondary" : "info"}
									style={isPast ? styles.badge : styles.examBadge}
								>
									{session.examType
										? `Exam · ${session.examType.toUpperCase()}`
										: "Exam"}
								</Badge>
								{isOngoing ? (
									<Badge variant="warning" style={styles.badge}>
										In Progress
									</Badge>
								) : isPast ? (
									<Badge variant="secondary" style={styles.badge}>
										Past
									</Badge>
								) : null}
							</>
						) : (
							<>
								{isOngoing ? (
									<Badge variant="warning" style={styles.badge}>
										Ongoing
									</Badge>
								) : effectiveIsClassRep &&
								  session.reportWindowOpen &&
								  !session.reportId ? (
									<Badge variant="warning" style={styles.badge}>
										Window Open
									</Badge>
								) : isPast ? (
									<Badge variant="secondary" style={styles.badge}>
										Past
									</Badge>
								) : null}
								{session.status === "cancelled" ? (
									<Badge variant="danger" style={styles.badge}>
										Cancelled
									</Badge>
								) : session.reportId ? (
									<Badge variant="primary" style={styles.badge}>
										Reported
									</Badge>
								) : !isPast && !isOngoing ? (
									<Badge variant={variant} style={styles.badge}>
										{label}
									</Badge>
								) : null}
							</>
						)}
					</View>
					{onMorePress && !isExam ? (
						<Pressable
							onPress={onMorePress}
							hitSlop={12}
							style={styles.moreBtn}
						>
							<MoreVertical size={18} color={colors.textMuted} />
						</Pressable>
					) : null}
				</View>

				{/* Course title */}
				<Text style={styles.courseTitle} numberOfLines={1}>
					{session.course.title}
				</Text>

				{/* Meta row — time + venue + lecturer/exam info */}
				<View style={styles.metaRow}>
					<View style={styles.metaItem}>
						<Clock size={13} color={colors.textSubtle} />
						<Text style={styles.metaText}>
							{session.startTime} – {session.endTime}
						</Text>
					</View>

					<View style={styles.metaItem}>
						<MapPin size={13} color={colors.textSubtle} />
						<Text style={styles.metaText} numberOfLines={1}>
							{session.venue.name}
						</Text>
					</View>

					{isExam && session.durationMinutes ? (
						<View style={styles.metaItem}>
							<GraduationCap size={13} color="#8B5CF6" />
							<Text style={[styles.metaText, { color: "#A78BFA" }]}>
								{session.durationMinutes} mins
							</Text>
						</View>
					) : lecturerNames ? (
						<View style={styles.metaItem}>
							<User size={13} color={colors.textSubtle} />
							<Text style={styles.metaText} numberOfLines={1}>
								{lecturerNames}
							</Text>
						</View>
					) : null}
				</View>

				{/* Reporting window indicator (lectures only, Class Reps only) */}
				{!isExam &&
				effectiveIsClassRep &&
				session.reportWindowOpen &&
				!session.reportId ? (
					<View style={styles.windowBanner}>
						<Text style={styles.windowText}>⏳ Reporting window open</Text>
					</View>
				) : !isExam && effectiveIsClassRep && session.reportId ? (
					<View style={[styles.windowBanner, styles.reportedBanner]}>
						<Text style={styles.reportedText}>✓ Reported</Text>
					</View>
				) : null}
			</View>
		</Pressable>
	);
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
	card: {
		backgroundColor: colors.surface,
		borderRadius: 16,
		borderWidth: 0.1,
		borderColor: colors.border,
		marginBottom: 12,
		overflow: "hidden",
		flexDirection: "row",
	},
	highlighted: {
		borderColor: colors.primary,
	},
	pressed: {
		opacity: 0.88,
	},
	pastExamCard: {
		opacity: 0.72,
	},
	accentBar: {
		width: 4,
		backgroundColor: colors.primary,
		borderTopLeftRadius: 16,
		borderBottomLeftRadius: 16,
	},
	body: {
		flex: 1,
		padding: 14,
	},
	topRow: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		marginBottom: 4,
	},
	courseInfo: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		flex: 1,
	},
	courseCode: {
		fontSize: 15,
		fontWeight: "700",
		color: colors.textMain,
	},
	badge: {
		marginLeft: 6,
	},
	examBadge: {
		marginLeft: 6,
		backgroundColor: "rgba(139, 92, 246, 0.15)",
		borderColor: "rgba(139, 92, 246, 0.35)",
	},
	moreBtn: {
		padding: 4,
	},
	courseTitle: {
		fontSize: 13,
		color: colors.textMuted,
		marginBottom: 10,
	},
	metaRow: {
		gap: 6,
	},
	metaItem: {
		flexDirection: "row",
		alignItems: "center",
		gap: 5,
	},
	metaText: {
		fontSize: 12,
		color: colors.textSubtle,
		fontWeight: "600",
	},
	windowBanner: {
		marginTop: 10,
		paddingHorizontal: 10,
		paddingVertical: 5,
		backgroundColor: "rgba(245,158,11,0.12)",
		borderRadius: 8,
		borderWidth: 1,
		borderColor: "rgba(245,158,11,0.25)",
		alignSelf: "flex-start",
	},
	windowText: {
		fontSize: 11,
		fontWeight: "700",
		color: colors.warning,
	},
	reportedBanner: {
		backgroundColor: "rgba(16,185,129,0.12)",
		borderColor: "rgba(16,185,129,0.25)",
	},
	reportedText: {
		fontSize: 11,
		fontWeight: "700",
		color: colors.primary,
	},
});
