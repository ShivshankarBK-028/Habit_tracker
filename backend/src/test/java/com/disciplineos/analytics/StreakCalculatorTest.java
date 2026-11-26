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
}
