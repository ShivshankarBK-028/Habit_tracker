package com.disciplineos.habit;

import java.time.LocalDate;
import java.time.Instant;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("habit_logs")
@CompoundIndex(name = "profile_habit_date_unique", def = "{'profileId': 1, 'habitId': 1, 'date': 1}", unique = true)
@CompoundIndex(name = "profile_log_date", def = "{'profileId': 1, 'date': 1}")
public record HabitLogDocument(@Id String id, String profileId, String habitId, LocalDate date,
        String status, Double targetValue, Double actualValue, String note, Instant createdAt, Instant updatedAt) {}
