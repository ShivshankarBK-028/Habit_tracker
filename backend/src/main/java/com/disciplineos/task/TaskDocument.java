package com.disciplineos.task;

import java.time.LocalDate;
import java.time.Instant;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;
import java.util.List;

@Document("tasks")
@CompoundIndex(name = "profile_task_due", def = "{'profileId': 1, 'dueDate': 1}")
public record TaskDocument(@Id String id, String profileId, String title, String description, String category,
        String priority, String status, LocalDate dueDate, Integer estimateMinutes, String parentTaskId,
        List<SubtaskData> subtasks, Instant createdAt, Instant updatedAt, Instant completedAt) {
    public record SubtaskData(String id, String title, boolean completed) {}
}
