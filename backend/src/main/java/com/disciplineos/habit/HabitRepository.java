package com.disciplineos.habit;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface HabitRepository extends MongoRepository<HabitDocument, String> {
    List<HabitDocument> findByProfileId(String profileId);
    Optional<HabitDocument> findByIdAndProfileId(String id, String profileId);
}
