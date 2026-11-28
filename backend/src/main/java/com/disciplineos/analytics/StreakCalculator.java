package com.disciplineos.analytics;

import com.disciplineos.habit.HabitDocument;
import com.disciplineos.habit.HabitLogDocument;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Scheduled skipped, missed, partial, and unlogged days break a run. Unscheduled days do not. */
public final class StreakCalculator {
    private StreakCalculator() {}
    public record Result(int currentStreak, int longestStreak, int totalCompletedDays) {}

    public static Result calculate(HabitDocument habit, List<HabitLogDocument> logs, LocalDate today) {
        if (!habit.active()) {
            var activeHistory = new HabitDocument(habit.id(),habit.profileId(),habit.name(),habit.description(),habit.category(),habit.type(),habit.frequency(),habit.days(),habit.targetValue(),habit.targetUnit(),true,habit.startDate(),habit.createdAt(),habit.updatedAt());
            var history = calculate(activeHistory,logs,today);
            return new Result(0,history.longestStreak(),history.totalCompletedDays());
        }
        Map<LocalDate, String> status = new HashMap<>();
        logs.forEach(log -> status.put(log.date(), log.status()));
        LocalDate start = habit.startDate() == null ? today : habit.startDate();
        if (start.isAfter(today)) return new Result(0, 0, 0);
        int run = 0, longest = 0, total = 0;
        for (LocalDate date = start; !date.isAfter(today); date = date.plusDays(1)) {
            if (!scheduled(habit, date)) continue;
            if ("COMPLETED".equals(status.get(date))) { run++; total++; longest = Math.max(longest, run); }
            else run = 0;
        }
        int current = 0;
        for (LocalDate date = today; !date.isBefore(start); date = date.minusDays(1)) {
            if (!scheduled(habit, date)) continue;
            if (date.equals(today) && status.get(date) == null) continue;
            if (!"COMPLETED".equals(status.get(date))) break;
            current++;
        }
        return new Result(current, longest, total);
    }

    public static boolean scheduled(HabitDocument habit, LocalDate date) {
        if (!habit.active() || habit.startDate() != null && date.isBefore(habit.startDate())) return false;
        int day = date.getDayOfWeek().getValue() % 7;
        return switch (habit.frequency()) {
            case "WEEKDAYS" -> day >= 1 && day <= 5;
            case "WEEKENDS" -> day == 0 || day == 6;
            case "CUSTOM" -> habit.days() != null && habit.days().contains(day);
            default -> true;
        };
    }
}
