package com.disciplineos.habit;

import java.time.LocalDate;
import java.time.Instant;
import java.util.List;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("habits")
@CompoundIndex(name = "profile_habits", def = "{'profileId': 1, 'active': 1}")
public record HabitDocument(@Id String id, String profileId, String name, String description, String category,
        String type, String frequency, List<Integer> days, Double targetValue, String targetUnit,
        boolean active, LocalDate startDate, Instant createdAt, Instant updatedAt) {}
