package com.disciplineos.analytics;

import com.disciplineos.habit.*;
import com.disciplineos.task.TaskDocument;
import com.disciplineos.task.TaskService;
import com.disciplineos.auth.UserAccount;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;

@RestController
@RequestMapping("/api/profiles/{profileId}")
public class AnalyticsController {
    private final HabitService habits; private final TaskService tasks;
    public AnalyticsController(HabitService h,TaskService t){habits=h;tasks=t;}
    public record CalendarLog(String id,String habitId,LocalDate date,String status,String note,Double targetValue,Double actualValue){}
    public record CalendarTask(String id,String title,String category,String priority,String status,LocalDate dueDate,java.time.Instant completedAt){}
    public record TaskPoint(LocalDate date,long completed){}
    @GetMapping("/dashboard") public Map<String,Object> dashboard(@PathVariable String profileId,Authentication authentication){
        ZoneId zone=zone(authentication);LocalDate today=LocalDate.now(zone);var hs=habits.list(profileId);var ls=habits.logsForRange(profileId,today.minusDays(365),today);var ts=tasks.list(profileId);
        long scheduled=hs.stream().filter(h->h.active()&&scheduled(h,today)).count();long done=ls.stream().filter(l->l.date().equals(today)&&"COMPLETED".equals(l.status())&&hs.stream().anyMatch(h->h.id().equals(l.habitId())&&h.active()&&scheduled(h,today))).count();
        var activity=new ArrayList<Map<String,Object>>();
        ls.stream().filter(l->"COMPLETED".equals(l.status())).sorted(Comparator.comparing(HabitLogDocument::date).reversed()).limit(5).forEach(l->hs.stream().filter(h->h.id().equals(l.habitId())).findFirst().ifPresent(h->activity.add(Map.of("date",l.date(),"title",h.name(),"kind","habit"))));
        ts.stream().filter(t->t.completedAt()!=null).sorted(Comparator.comparing(TaskDocument::completedAt).reversed()).limit(5).forEach(t->activity.add(Map.of("date",t.completedAt().atZone(zone).toLocalDate(),"title",t.title(),"kind","task")));
        return Map.of("date",today,"scheduledHabits",scheduled,"completedHabits",done,"pendingTasks",ts.stream().filter(t->"PENDING".equals(t.status())&&today.equals(t.dueDate())).count(),"completedTasks",ts.stream().filter(t->"COMPLETED".equals(t.status())&&today.equals(t.completedAt()==null?null:t.completedAt().atZone(zone).toLocalDate())).count(),"weeklyHabitPercent",rate(hs,ls,today.minusDays(6),today),"recentActivity",activity.stream().limit(5).toList());
    }
    @GetMapping("/calendar") public Map<String,Object> calendar(@PathVariable String profileId,@RequestParam LocalDate from,@RequestParam LocalDate to){var ts=tasks.list(profileId);var logDtos=habits.logsForRange(profileId,from,to).stream().map(l->new CalendarLog(l.id(),l.habitId(),l.date(),l.status(),l.note(),l.targetValue(),l.actualValue())).toList();var taskDtos=ts.stream().filter(t->t.dueDate()!=null&&!t.dueDate().isBefore(from)&&!t.dueDate().isAfter(to)).map(t->new CalendarTask(t.id(),t.title(),t.category(),t.priority(),t.status(),t.dueDate(),t.completedAt())).toList();return Map.of("from",from,"to",to,"habitLogs",logDtos,"tasks",taskDtos);}
    @GetMapping("/analytics") public Map<String,Object> analytics(@PathVariable String profileId,@RequestParam(defaultValue="30") int days,Authentication authentication){ZoneId zone=zone(authentication);LocalDate end=LocalDate.now(zone),start=end.minusDays(Math.max(1,Math.min(days,365))-1);var hs=habits.list(profileId);var ls=habits.logsForRange(profileId,start,end);var ts=tasks.list(profileId);var trend=new ArrayList<Map<String,Object>>();for(LocalDate d=start;!d.isAfter(end);d=d.plusDays(1)){final LocalDate date=d;long sched=hs.stream().filter(h->h.active()&&scheduled(h,date)).count();long done=ls.stream().filter(l->l.date().equals(date)&&"COMPLETED".equals(l.status())&&hs.stream().anyMatch(h->h.id().equals(l.habitId())&&h.active()&&scheduled(h,date))).count();trend.add(Map.of("date",d,"scheduled",sched,"completed",done,"percent",sched==0?0:Math.round(100.0*done/sched)));}var taskPoints=ts.stream().filter(t->t.completedAt()!=null&&!t.completedAt().isBefore(start.atStartOfDay(zone).toInstant())).map(t->new TaskPoint(t.completedAt().atZone(zone).toLocalDate(),1)).toList();return Map.of("from",start,"to",end,"completionPercent",rate(hs,ls,start,end),"habitTrend",trend,"completedTasks",taskPoints);}
    @GetMapping("/habits/{habitId}/stats") public Map<String,Object> stats(@PathVariable String profileId,@PathVariable String habitId,Authentication authentication){var habit=habits.require(profileId,habitId);var all=habits.logsForHabit(profileId,habitId);LocalDate today=LocalDate.now(zone(authentication));var result=StreakCalculator.calculate(habit,all,today);return Map.of("currentStreak",result.currentStreak(),"longestStreak",result.longestStreak(),"totalCompletedDays",result.totalCompletedDays(),"weeklyCompletionPercent",rate(List.of(habit),all,today.minusDays(6),today),"monthlyCompletionPercent",rate(List.of(habit),all,today.minusDays(29),today));}
    private static ZoneId zone(Authentication authentication){var user=(UserAccount)authentication.getPrincipal();return ZoneId.of(user.timezone()==null||user.timezone().isBlank()?"UTC":user.timezone());}
    private static boolean scheduled(HabitDocument h,LocalDate d){return StreakCalculator.scheduled(h,d);}
    private static int rate(List<HabitDocument> hs,List<HabitLogDocument> logs,LocalDate from,LocalDate to){int total=0,done=0;Map<String,Set<LocalDate>> success=new HashMap<>();logs.stream().filter(l->"COMPLETED".equals(l.status())).forEach(l->success.computeIfAbsent(l.habitId(),k->new HashSet<>()).add(l.date()));for(var h:hs)if(h.active())for(LocalDate d=from;!d.isAfter(to);d=d.plusDays(1))if(scheduled(h,d)){total++;if(success.getOrDefault(h.id(),Set.of()).contains(d))done++;}return total==0?0:Math.round(100f*done/total);}
}
