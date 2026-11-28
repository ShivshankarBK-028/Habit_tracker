package com.disciplineos.friends;

import com.disciplineos.auth.UserAccount;
import com.disciplineos.auth.UserAccountRepository;
import com.disciplineos.analytics.StreakCalculator;
import com.disciplineos.habit.HabitDocument;
import com.disciplineos.habit.HabitLogDocument;
import com.disciplineos.habit.HabitService;
import com.disciplineos.task.TaskDocument;
import com.disciplineos.task.TaskService;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/friends")
public class FriendsController {
    private final UserAccountRepository accounts; private final HabitService habits; private final TaskService tasks;
    public FriendsController(UserAccountRepository accounts,HabitService habits,TaskService tasks){this.accounts=accounts;this.habits=habits;this.tasks=tasks;}
    public record FriendSummary(String userId,String username,int currentStreak,int longestStreak,int todayCompletionPercent,int weeklyConsistencyPercent,long completedTasksThisWeek){}
    public record GroupSummary(int memberCount,int averageWeeklyConsistencyPercent,long completedTasksThisWeek){}
    @GetMapping public List<FriendSummary> list(Authentication authentication){requireGroupMember(authentication);return accounts.findAll().stream().map(this::summary).toList();}
    @GetMapping("/group-summary") public GroupSummary group(Authentication authentication){requireGroupMember(authentication);var all=accounts.findAll().stream().map(this::summary).toList();return new GroupSummary(all.size(),all.isEmpty()?0:(int)Math.round(all.stream().mapToInt(FriendSummary::weeklyConsistencyPercent).average().orElse(0)),all.stream().mapToLong(FriendSummary::completedTasksThisWeek).sum());}
    @GetMapping("/{userId}") public FriendSummary member(@PathVariable String userId,Authentication authentication){requireGroupMember(authentication);return summary(accounts.findById(userId).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Friend not found")));}
    private static void requireGroupMember(Authentication authentication){if(!(authentication.getPrincipal() instanceof UserAccount))throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);}
    private FriendSummary summary(UserAccount member){
        ZoneId zone=ZoneId.of(member.timezone()==null||member.timezone().isBlank()?"UTC":member.timezone());LocalDate today=LocalDate.now(zone),weekStart=today.minusDays(6);
        List<HabitDocument> definitions=habits.list(member.profileId());List<HabitLogDocument> records=habits.logsForRange(member.profileId(),weekStart,today);
        var logByHabit=new HashMap<String,List<HabitLogDocument>>();records.forEach(log->logByHabit.computeIfAbsent(log.habitId(),key->new ArrayList<>()).add(log));
        int current=0,longest=0;for(var habit:definitions){var streak=StreakCalculator.calculate(habit,habits.logsForHabit(member.profileId(),habit.id()),today);current=Math.max(current,streak.currentStreak());longest=Math.max(longest,streak.longestStreak());}
        Set<String> completed=new HashSet<>();records.stream().filter(log->"COMPLETED".equals(log.status())).forEach(log->completed.add(log.habitId()+"|"+log.date()));
        int todayScheduled=0,todayDone=0,weeklyScheduled=0,weeklyDone=0;
        for(var habit:definitions)if(habit.active())for(LocalDate day=weekStart;!day.isAfter(today);day=day.plusDays(1))if(StreakCalculator.scheduled(habit,day)){weeklyScheduled++;if(completed.contains(habit.id()+"|"+day))weeklyDone++;if(day.equals(today)){todayScheduled++;if(completed.contains(habit.id()+"|"+day))todayDone++;}}
        var completedThisWeek=tasks.list(member.profileId()).stream().filter(task->task.completedAt()!=null&&!task.completedAt().isBefore(weekStart.atStartOfDay(zone).toInstant())&&task.completedAt().isBefore(today.plusDays(1).atStartOfDay(zone).toInstant())).count();
        return new FriendSummary(member.id(),member.username(),current,longest,percent(todayDone,todayScheduled),percent(weeklyDone,weeklyScheduled),completedThisWeek);
    }
    private static int percent(int done,int scheduled){return scheduled==0?0:Math.round(100f*done/scheduled);}
}
