package com.disciplineos.habit;

import static org.assertj.core.api.Assertions.assertThat;

import com.disciplineos.profile.ProfileDocument;
import com.disciplineos.profile.ProfileRepository;
import com.disciplineos.task.TaskDocument;
import com.disciplineos.task.TaskRepository;
import com.disciplineos.task.TaskService;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.mongodb.core.MongoTemplate;

@SpringBootTest(properties={"spring.data.mongodb.uri=mongodb://localhost:27017/disciplineos_integration_test","app.jwt.secret=test-secret-with-32-bytes-minimum-for-deterministic-tests"})
class HabitLogMongoIntegrationTest {
    @Autowired HabitService service;
    @Autowired ProfileRepository profiles;
    @Autowired HabitRepository habits;
    @Autowired HabitLogRepository logs;
    @Autowired MongoTemplate mongo;
    @Autowired TaskRepository tasks;
    @Autowired TaskService taskService;
    private String profileId;
    private String habitId;

    @AfterEach void cleanTemporaryData() {
        mongo.getDb().drop();
    }

    @Test void dateRangeQueriesAreProfileScopedAndRepeatedLogUpdatesPersistAsOneRecord() {
        String suffix=java.util.UUID.randomUUID().toString();
        var profile=profiles.save(new ProfileDocument(null,"integration-"+suffix,"dark",Instant.now())); profileId=profile.id();
        var now=Instant.parse("2024-01-01T00:00:00Z");
        var habit=habits.save(new HabitDocument(null,profileId,"test habit","","PERSONAL","POSITIVE","DAILY",List.of(),null,null,true,LocalDate.parse("2024-01-01"),now,now)); habitId=habit.id();
        service.saveLog(new HabitLogDocument(null,profileId,habitId,LocalDate.parse("2024-01-01"),"COMPLETED",null,null,"first",now,now));
        service.saveLog(new HabitLogDocument(null,profileId,habitId,LocalDate.parse("2024-01-02"),"SKIPPED",null,null,"",now,now));
        var original=service.logsForHabit(profileId,habitId).get(0);
        service.saveLog(new HabitLogDocument(original.id(),profileId,habitId,LocalDate.parse("2024-01-01"),"PARTIAL",null,null,"updated",original.createdAt(),Instant.now()));

        assertThat(service.logsForRange(profileId,LocalDate.parse("2024-01-01"),LocalDate.parse("2024-01-01"))).hasSize(1).allSatisfy(log->{assertThat(log.status()).isEqualTo("PARTIAL");assertThat(log.note()).isEqualTo("updated");});
        assertThat(service.logsForRange(profileId,LocalDate.parse("2024-01-02"),LocalDate.parse("2024-01-02"))).extracting(HabitLogDocument::status).containsExactly("SKIPPED");
        assertThat(service.logsForRange(profileId,LocalDate.parse("2024-01-03"),LocalDate.parse("2024-01-04"))).isEmpty();
        assertThat(logs.count()).isEqualTo(2);
    }

    @Test void taskStatusUpdatesPersistAndRemainProfileScoped() {
        String suffix=java.util.UUID.randomUUID().toString();
        var profile=profiles.save(new ProfileDocument(null,"task-integration-"+suffix,"dark",Instant.now()));
        var now=Instant.now();
        var task=tasks.save(new TaskDocument(null,profile.id(),"test task","private","PERSONAL","MEDIUM","PENDING",LocalDate.parse("2024-04-01"),30,null,List.of(),now,now,null));
        var completed=tasks.save(new TaskDocument(task.id(),profile.id(),task.title(),task.description(),task.category(),task.priority(),"COMPLETED",task.dueDate(),task.estimateMinutes(),task.parentTaskId(),task.subtasks(),task.createdAt(),Instant.now(),Instant.now()));
        assertThat(taskService.list(profile.id())).singleElement().satisfies(saved->{assertThat(saved.id()).isEqualTo(completed.id());assertThat(saved.status()).isEqualTo("COMPLETED");assertThat(saved.dueDate()).isEqualTo(LocalDate.parse("2024-04-01"));});
        assertThat(taskService.require(profile.id(),task.id()).completedAt()).isNotNull();
        assertThat(org.assertj.core.api.Assertions.catchThrowable(()->taskService.require("another-profile",task.id())))
                .isInstanceOf(org.springframework.web.server.ResponseStatusException.class);
    }
}
