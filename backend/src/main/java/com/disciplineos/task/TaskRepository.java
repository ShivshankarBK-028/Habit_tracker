package com.disciplineos.task;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface TaskRepository extends MongoRepository<TaskDocument, String> {
    List<TaskDocument> findByProfileId(String profileId);
    Optional<TaskDocument> findByIdAndProfileId(String id, String profileId);
    void deleteByProfileId(String profileId);
}
