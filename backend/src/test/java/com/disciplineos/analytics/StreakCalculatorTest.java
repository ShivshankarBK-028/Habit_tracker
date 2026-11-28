package com.disciplineos.analytics;

import static org.assertj.core.api.Assertions.assertThat;
import com.disciplineos.habit.HabitDocument;
import com.disciplineos.habit.HabitLogDocument;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class StreakCalculatorTest {
    private static HabitDocument habit(String frequency, List<Integer> days, LocalDate start) {
        return new HabitDocument("h", "p", "Habit", "", "HEALTH", "POSITIVE", frequency, days, null, null, true, start, Instant.EPOCH, Instant.EPOCH);
    }
    private static HabitLogDocument log(LocalDate date, String status) { return new HabitLogDocument(date.toString(),"p","h",date,status,null,null,"",Instant.EPOCH,Instant.EPOCH); }

    @Test void weekdayStreakIgnoresWeekend() {
        var h=habit("WEEKDAYS",List.of(),LocalDate.parse("2026-11-20"));
        var logs=List.of(log(LocalDate.parse("2026-11-20"),"COMPLETED"),log(LocalDate.parse("2026-11-23"),"COMPLETED"),log(LocalDate.parse("2026-11-24"),"COMPLETED"));
        assertThat(StreakCalculator.calculate(h,logs,LocalDate.parse("2026-11-24")).currentStreak()).isEqualTo(3);
    }
    @Test void skippedAndPartialDaysBreakStreaks() {
        var h=habit("DAILY",List.of(),LocalDate.parse("2026-11-20"));
        var logs=List.of(log(LocalDate.parse("2026-11-20"),"COMPLETED"),log(LocalDate.parse("2026-11-21"),"SKIPPED"),log(LocalDate.parse("2026-11-22"),"PARTIAL"),log(LocalDate.parse("2026-11-23"),"COMPLETED"));
        var result=StreakCalculator.calculate(h,logs,LocalDate.parse("2026-11-23"));
        assertThat(result.currentStreak()).isEqualTo(1); assertThat(result.longestStreak()).isEqualTo(1); assertThat(result.totalCompletedDays()).isEqualTo(2);
    }
    @Test void missingScheduledDayBreaksStreakButUnscheduledCustomDayDoesNot() {
        var h=habit("CUSTOM",List.of(1,3,5),LocalDate.parse("2026-11-20"));
        var logs=List.of(log(LocalDate.parse("2026-11-20"),"COMPLETED"),log(LocalDate.parse("2026-11-23"),"COMPLETED"),log(LocalDate.parse("2026-11-25"),"MISSED"));
        assertThat(StreakCalculator.calculate(h,logs,LocalDate.parse("2026-11-24")).currentStreak()).isEqualTo(2);
        assertThat(StreakCalculator.calculate(h,logs,LocalDate.parse("2026-11-25")).currentStreak()).isEqualTo(0);
    }
    @Test void todayWithoutLogDoesNotBreakTheCurrentStreak() {
        var h=habit("DAILY",List.of(),LocalDate.parse("2026-11-22"));
        var logs=List.of(log(LocalDate.parse("2026-11-22"),"COMPLETED"),log(LocalDate.parse("2026-11-23"),"COMPLETED"));
        assertThat(StreakCalculator.calculate(h,logs,LocalDate.parse("2026-11-24")).currentStreak()).isEqualTo(2);
    }

    @Test void sevenDayStreakIsDeterministicAcrossAnInjectedDate() {
        var h=habit("DAILY",List.of(),LocalDate.parse("2024-01-01"));
        var logs=List.of("2024-01-01","2024-01-02","2024-01-03","2024-01-04","2024-01-05","2024-01-06","2024-01-07").stream().map(d->log(LocalDate.parse(d),"COMPLETED")).toList();
        assertThat(StreakCalculator.calculate(h,logs,LocalDate.parse("2024-01-07"))).isEqualTo(new StreakCalculator.Result(7,7,7));
    }

    @Test void weekdaysAndWeekendsIgnoreTheirUnscheduledDays() {
        var weekdays=habit("WEEKDAYS",List.of(),LocalDate.parse("2024-05-06"));
        var weekdayLogs=List.of("2024-05-06","2024-05-07","2024-05-08","2024-05-09","2024-05-10").stream().map(d->log(LocalDate.parse(d),"COMPLETED")).toList();
        assertThat(StreakCalculator.calculate(weekdays,weekdayLogs,LocalDate.parse("2024-05-12")).currentStreak()).isEqualTo(5);
        var weekends=habit("WEEKENDS",List.of(),LocalDate.parse("2024-05-04"));
        var weekendLogs=List.of("2024-05-04","2024-05-05","2024-05-11","2024-05-12").stream().map(d->log(LocalDate.parse(d),"COMPLETED")).toList();
        assertThat(StreakCalculator.calculate(weekends,weekendLogs,LocalDate.parse("2024-05-12")).currentStreak()).isEqualTo(4);
    }

    @Test void partialMissedAndSkippedAllBreakRunsAndOnlyCompletedDaysCount() {
        for (String status : List.of("PARTIAL","MISSED","SKIPPED")) {
            var h=habit("DAILY",List.of(),LocalDate.parse("2024-02-01"));
            var logs=List.of(log(LocalDate.parse("2024-02-01"),"COMPLETED"),log(LocalDate.parse("2024-02-02"),status),log(LocalDate.parse("2024-02-03"),"COMPLETED"));
            assertThat(StreakCalculator.calculate(h,logs,LocalDate.parse("2024-02-03"))).isEqualTo(new StreakCalculator.Result(1,1,2));
        }
    }

    @Test void startDateAndYearBoundaryAreIncludedCorrectly() {
        var h=habit("DAILY",List.of(),LocalDate.parse("2023-12-30"));
        var logs=List.of("2023-12-29","2023-12-30","2023-12-31","2024-01-01").stream().map(d->log(LocalDate.parse(d),"COMPLETED")).toList();
        assertThat(StreakCalculator.calculate(h,logs,LocalDate.parse("2024-01-01"))).isEqualTo(new StreakCalculator.Result(3,3,3));
    }

    @Test void inactiveHabitsKeepHistoricalTotalsButHaveNoCurrentStreak() {
        var active=habit("DAILY",List.of(),LocalDate.parse("2024-01-01"));
        var inactive=new HabitDocument(active.id(),active.profileId(),active.name(),active.description(),active.category(),active.type(),active.frequency(),active.days(),active.targetValue(),active.targetUnit(),false,active.startDate(),active.createdAt(),active.updatedAt());
        var logs=List.of(log(LocalDate.parse("2024-01-01"),"COMPLETED"));
        assertThat(StreakCalculator.calculate(inactive,logs,LocalDate.parse("2024-01-01"))).isEqualTo(new StreakCalculator.Result(0,1,1));
    }

    @Test void duplicateDateInputsResolveToLatestStatusAndEmptyLogsStayZero() {
        var h=habit("DAILY",List.of(),LocalDate.parse("2024-03-01"));
        assertThat(StreakCalculator.calculate(h,List.of(),LocalDate.parse("2024-03-01"))).isEqualTo(new StreakCalculator.Result(0,0,0));
        var logs=List.of(log(LocalDate.parse("2024-03-01"),"COMPLETED"),log(LocalDate.parse("2024-03-01"),"PARTIAL"));
        assertThat(StreakCalculator.calculate(h,logs,LocalDate.parse("2024-03-01"))).isEqualTo(new StreakCalculator.Result(0,0,0));
    }
}
