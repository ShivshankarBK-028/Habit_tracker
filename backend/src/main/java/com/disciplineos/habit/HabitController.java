package com.disciplineos.habit;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import jakarta.validation.Valid;
import jakarta.validation.constraints.PositiveOrZero;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/profiles/{profileId}")
public class HabitController {
    private final HabitService habits;
    public HabitController(HabitService h) { habits=h; }
    public record HabitInput(@NotBlank @Size(max=60) String name, @Size(max=500) String description,
            @Pattern(regexp="(?i)HEALTH|FITNESS|CAREER|EDUCATION|PERSONAL") String category,
            @Pattern(regexp="(?i)POSITIVE|NEGATIVE") String type,
            @Pattern(regexp="(?i)DAILY|WEEKDAYS|WEEKENDS|CUSTOM") String frequency,
            List<@Min(0) @Max(6) Integer> days, @PositiveOrZero Double targetValue,
            @Size(max=40) String targetUnit, Boolean active, LocalDate startDate) {}
    public record HabitOutput(String id, String profileId, String name, String description, String category, String type, String frequency, List<Integer> days, Double targetValue, String targetUnit, boolean active, LocalDate startDate, Instant createdAt, Instant updatedAt) {}
    public record LogInput(LocalDate date, @Pattern(regexp="(?i)COMPLETED|SKIPPED|MISSED|PARTIAL") String status,
            @PositiveOrZero Double targetValue, @PositiveOrZero Double actualValue, @Size(max=500) String note) {}
    public record LogOutput(String id, String profileId, String habitId, LocalDate date, String status, Double targetValue, Double actualValue, String note, Instant createdAt, Instant updatedAt) {}
    @GetMapping("/habits") public List<HabitOutput> list(@PathVariable String profileId) { return habits.list(profileId).stream().map(HabitController::out).toList(); }
    @PostMapping("/habits") @ResponseStatus(HttpStatus.CREATED) public HabitOutput create(@PathVariable String profileId, @Valid @RequestBody HabitInput in) { validateSchedule(in); var now=Instant.now(); return out(habits.save(new HabitDocument(null,profileId,in.name().trim(),v(in.description()),upper(in.category(),"PERSONAL"),upper(in.type(),"POSITIVE"),upper(in.frequency(),"DAILY"),in.days()==null?List.of():in.days(),in.targetValue(),in.targetUnit(),in.active()==null||in.active(),in.startDate()==null?LocalDate.now():in.startDate(),now,now))); }
    @GetMapping("/habits/{habitId}") public HabitOutput get(@PathVariable String profileId,@PathVariable String habitId) { return out(habits.require(profileId,habitId)); }
    @PutMapping("/habits/{habitId}") public HabitOutput update(@PathVariable String profileId,@PathVariable String habitId,@Valid @RequestBody HabitInput in) { validateSchedule(in); var old=habits.require(profileId,habitId); return out(habits.save(new HabitDocument(old.id(),profileId,in.name().trim(),v(in.description()),upper(in.category(),"PERSONAL"),upper(in.type(),"POSITIVE"),upper(in.frequency(),"DAILY"),in.days()==null?List.of():in.days(),in.targetValue(),in.targetUnit(),in.active()==null||in.active(),in.startDate()==null?old.startDate():in.startDate(),old.createdAt(),Instant.now()))); }
    @DeleteMapping("/habits/{habitId}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(@PathVariable String profileId,@PathVariable String habitId) { habits.delete(profileId,habitId); }
    @GetMapping("/habits/{habitId}/logs") public List<LogOutput> habitLogs(@PathVariable String profileId,@PathVariable String habitId) { return habits.logsForHabit(profileId,habitId).stream().map(HabitController::out).toList(); }
    @PostMapping("/habits/{habitId}/logs") @ResponseStatus(HttpStatus.CREATED) public LogOutput addLog(@PathVariable String profileId,@PathVariable String habitId,@Valid @RequestBody LogInput in) { if (in.date()==null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"date is required"); return putLog(profileId,habitId,in.date(),in); }
    @PutMapping("/habits/{habitId}/logs/{date}") public LogOutput putLog(@PathVariable String profileId,@PathVariable String habitId,@PathVariable LocalDate date,@Valid @RequestBody LogInput in) { var existing=habits.logsForHabit(profileId,habitId).stream().filter(x->x.date().equals(date)).findFirst().orElse(null); var now=Instant.now(); return out(habits.saveLog(new HabitLogDocument(existing==null?null:existing.id(),profileId,habitId,date,in.status()==null?null:upper(in.status(),null),in.targetValue(),in.actualValue(),v(in.note()),existing==null?now:existing.createdAt(),now))); }
    @DeleteMapping("/habits/{habitId}/logs/{date}") @ResponseStatus(HttpStatus.NO_CONTENT) public void deleteLog(@PathVariable String profileId,@PathVariable String habitId,@PathVariable LocalDate date) { habits.deleteLog(profileId,habitId,date); }
    @GetMapping("/habit-logs") public List<LogOutput> profileLogs(@PathVariable String profileId,@RequestParam LocalDate from,@RequestParam LocalDate to) { return habits.logsForRange(profileId,from,to).stream().map(HabitController::out).toList(); }
    private void validateSchedule(HabitInput in) { if ("CUSTOM".equalsIgnoreCase(in.frequency()) && (in.days()==null || in.days().isEmpty())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Custom frequency requires at least one weekday"); }
    private static String upper(String s,String d) { return s==null||s.isBlank()?d:s.trim().toUpperCase(); } private static String v(String s) { return s==null?"":s; }
    private static HabitOutput out(HabitDocument h) { return new HabitOutput(h.id(),h.profileId(),h.name(),h.description(),h.category(),h.type(),h.frequency(),h.days(),h.targetValue(),h.targetUnit(),h.active(),h.startDate(),h.createdAt(),h.updatedAt()); }
    private static LogOutput out(HabitLogDocument l) { return new LogOutput(l.id(),l.profileId(),l.habitId(),l.date(),l.status(),l.targetValue(),l.actualValue(),l.note(),l.createdAt(),l.updatedAt()); }
}
