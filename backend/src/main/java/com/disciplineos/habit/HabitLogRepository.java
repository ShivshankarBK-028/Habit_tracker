package com.disciplineos.habit;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface HabitLogRepository extends MongoRepository<HabitLogDocument, String> {
    List<HabitLogDocument> findByProfileIdAndHabitIdOrderByDateAsc(String profileId, String habitId);
    List<HabitLogDocument> findByProfileIdOrderByDateAsc(String profileId);
    List<HabitLogDocument> findByProfileIdAndDateBetweenOrderByDateAsc(String profileId, LocalDate from, LocalDate to);
    void deleteByProfileIdAndHabitId(String profileId, String habitId);
    void deleteByProfileId(String profileId);
}
