package com.disciplineos.task;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Positive;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import com.disciplineos.auth.UserAccount;
import java.time.ZoneId;

@RestController
@RequestMapping("/api/profiles/{profileId}/tasks")
public class TaskController {
    private final TaskService tasks;
    public TaskController(TaskService t){tasks=t;}
    public record Subtask(String id,String title,boolean completed) {}
    public record TaskInput(@NotBlank @Size(max=100) String title,@Size(max=1000) String description,
            @Size(max=40) String category,@Pattern(regexp="(?i)LOW|MEDIUM|HIGH") String priority,
            @Pattern(regexp="(?i)PENDING|COMPLETED") String status,LocalDate dueDate,
            @Positive Integer estimateMinutes,String parentTaskId,List<@Valid Subtask> subtasks) {}
    public record TaskOutput(String id,String profileId,String title,String description,String category,String priority,String status,LocalDate dueDate,Integer estimateMinutes,String parentTaskId,List<Subtask> subtasks,Instant createdAt,Instant updatedAt,Instant completedAt) {}
    public record StatusInput(@Pattern(regexp="(?i)PENDING|COMPLETED") String status){}
    @GetMapping public List<TaskOutput> list(@PathVariable String profileId,@RequestParam(required=false) String status,@RequestParam(required=false) String priority,@RequestParam(required=false) String category,@RequestParam(required=false) LocalDate date,@RequestParam(required=false) LocalDate from,@RequestParam(required=false) LocalDate to,@RequestParam(required=false) Boolean overdue,Authentication authentication) {
        var account=(UserAccount)authentication.getPrincipal();LocalDate today=LocalDate.now(ZoneId.of(account.timezone()==null?"UTC":account.timezone()));
        return tasks.list(profileId).stream().filter(t->status==null||t.status().equalsIgnoreCase(status)).filter(t->priority==null||t.priority().equalsIgnoreCase(priority)).filter(t->category==null||t.category().equalsIgnoreCase(category)).filter(t->date==null||date.equals(t.dueDate())).filter(t->from==null||t.dueDate()!=null&&!t.dueDate().isBefore(from)).filter(t->to==null||t.dueDate()!=null&&!t.dueDate().isAfter(to)).filter(t->!Boolean.TRUE.equals(overdue)||"PENDING".equals(t.status())&&t.dueDate()!=null&&t.dueDate().isBefore(today)).map(TaskController::out).toList();
    }
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public TaskOutput create(@PathVariable String profileId,@Valid @RequestBody TaskInput in){Instant now=Instant.now();String status=up(in.status(),"PENDING");return out(tasks.save(new TaskDocument(null,profileId,in.title().trim(),v(in.description()),up(in.category(),"PERSONAL"),up(in.priority(),"MEDIUM"),status,in.dueDate(),in.estimateMinutes(),in.parentTaskId(),subtasks(in.subtasks()),now,now,"COMPLETED".equals(status)?now:null)));}
    @GetMapping("/{taskId}") public TaskOutput get(@PathVariable String profileId,@PathVariable String taskId){return out(tasks.require(profileId,taskId));}
    @PutMapping("/{taskId}") public TaskOutput update(@PathVariable String profileId,@PathVariable String taskId,@Valid @RequestBody TaskInput in){var old=tasks.require(profileId,taskId);String status=up(in.status(),old.status());return out(tasks.save(new TaskDocument(old.id(),profileId,in.title().trim(),v(in.description()),up(in.category(),"PERSONAL"),up(in.priority(),"MEDIUM"),status,in.dueDate(),in.estimateMinutes(),in.parentTaskId(),subtasks(in.subtasks()),old.createdAt(),Instant.now(),"COMPLETED".equals(status)?(old.completedAt()==null?Instant.now():old.completedAt()):null)));}
    @PatchMapping("/{taskId}/status") public TaskOutput status(@PathVariable String profileId,@PathVariable String taskId,@Valid @RequestBody StatusInput in){var old=tasks.require(profileId,taskId);String status=up(in.status(),"PENDING");return out(tasks.save(new TaskDocument(old.id(),old.profileId(),old.title(),old.description(),old.category(),old.priority(),status,old.dueDate(),old.estimateMinutes(),old.parentTaskId(),old.subtasks(),old.createdAt(),Instant.now(),"COMPLETED".equals(status)?Instant.now():null)));}
    @DeleteMapping("/{taskId}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(@PathVariable String profileId,@PathVariable String taskId){tasks.delete(profileId,taskId);}
    private static String up(String v,String d){return v==null||v.isBlank()?d:v.trim().toUpperCase();} private static String v(String v){return v==null?"":v;}
    private static List<TaskDocument.SubtaskData> subtasks(List<Subtask> values){return values==null?List.of():values.stream().map(s->new TaskDocument.SubtaskData(s.id(),s.title(),s.completed())).toList();}
    private static TaskOutput out(TaskDocument t){return new TaskOutput(t.id(),t.profileId(),t.title(),t.description(),t.category(),t.priority(),t.status(),t.dueDate(),t.estimateMinutes(),t.parentTaskId(),t.subtasks()==null?List.of():t.subtasks().stream().map(s->new Subtask(s.id(),s.title(),s.completed())).toList(),t.createdAt(),t.updatedAt(),t.completedAt());}
}
