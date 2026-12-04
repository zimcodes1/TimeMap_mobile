import React from 'react';
import { Tabs } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import {
  CalendarDays,
  CalendarRange,
  FileText,
  BarChart3,
  User,
} from 'lucide-react-native';
import { colors } from '@/theme/colors';
import { Text } from '@/components/common/Text';
import { useAuth } from '@/context/AuthContext';
import { useReportsBadgeCount } from '@/hooks/useReports';
import { useActiveSemester } from '@/hooks/useAcademicSessions';

const EXAM_PURPLE = '#7C3AED';

// ─── Custom tab badge (notification count) ────────────────────────────────────

const TabBadge: React.FC<{ count: number }> = ({ count }) => {
  if (count <= 0) return null;
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
};

// ─── Tab icon wrapper ─────────────────────────────────────────────────────────

interface TabIconProps {
  Icon: React.ElementType;
  focused: boolean;
  badge?: number;
  accentColor?: string;
}

const TabIcon: React.FC<TabIconProps> = ({ Icon, focused, badge, accentColor }) => {
  const activeColor = accentColor ?? colors.primary;
  return (
    <View style={styles.iconWrapper}>
      <Icon
        size={22}
        color={focused ? activeColor : colors.textSubtle}
        strokeWidth={focused ? 2.2 : 1.8}
      />
      {badge ? <TabBadge count={badge} /> : null}
    </View>
  );
};

// ─── Layout ───────────────────────────────────────────────────────────────────

export default function TabsLayout() {
  const { user } = useAuth();
  const canAccessReports = Boolean(user?.isClassRep || user?.role === 'class_rep' || user?.role === 'lecturer');
  const reportsBadgeCount = useReportsBadgeCount();
  const { activeSemester } = useActiveSemester();

  const isExamPeriod = React.useMemo(() => {
    if (!activeSemester?.examStartDate || !activeSemester?.examEndDate) return false;
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    return today >= activeSemester.examStartDate && today <= activeSemester.examEndDate;
  }, [activeSemester]);

  const todayAccent = isExamPeriod ? EXAM_PURPLE : colors.primary;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSubtle,
        tabBarLabelStyle: styles.tabLabel,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Today',
          tabBarActiveTintColor: todayAccent,
          tabBarIcon: ({ focused }) => (
            <TabIcon Icon={CalendarDays} focused={focused} accentColor={todayAccent} />
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendar',
          tabBarIcon: ({ focused }) => (
            <TabIcon Icon={CalendarRange} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: 'Reports',
          href: canAccessReports ? '/(tabs)/reports' : null,
          tabBarIcon: ({ focused }) => (
            <TabIcon
              Icon={FileText}
              focused={focused}
              badge={reportsBadgeCount > 0 ? reportsBadgeCount : undefined}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="analytics"
        options={{
          title: 'Analytics',
          tabBarIcon: ({ focused }) => (
            <TabIcon Icon={BarChart3} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => (
            <TabIcon Icon={User} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    height: 62,
    paddingBottom: 10,
    paddingTop: 8,
  },
  tabLabel: {
    fontSize: 10,
    fontFamily: 'Source',
    fontWeight: '600',
    marginTop: 2,
  },
  iconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -8,
    backgroundColor: colors.danger,
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 1,
    minWidth: 16,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#ffffff',
  },
});
