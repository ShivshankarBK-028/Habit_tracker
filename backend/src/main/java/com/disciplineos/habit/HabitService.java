package com.disciplineos.habit;

import com.disciplineos.profile.ProfileService;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class HabitService {
    private final HabitRepository habits; private final HabitLogRepository logs; private final ProfileService profiles;
    public HabitService(HabitRepository h,HabitLogRepository l,ProfileService p){habits=h;logs=l;profiles=p;}
    public List<HabitDocument> list(String profileId){profiles.require(profileId);return habits.findByProfileId(profileId);}
    public HabitDocument require(String profileId,String habitId){profiles.require(profileId);return habits.findByIdAndProfileId(habitId,profileId).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Habit not found for this profile"));}
    public HabitDocument save(HabitDocument habit){return habits.save(habit);}
    public void delete(String profileId,String habitId){require(profileId,habitId);logs.deleteByProfileIdAndHabitId(profileId,habitId);habits.deleteById(habitId);}
    public List<HabitLogDocument> logsForHabit(String profileId,String habitId){require(profileId,habitId);return logs.findByProfileIdAndHabitIdOrderByDateAsc(profileId,habitId);}
    public List<HabitLogDocument> logsForRange(String profileId,LocalDate from,LocalDate to){profiles.require(profileId);if(from.isAfter(to))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"from must be on or before to");return habits.findByProfileId(profileId).stream().flatMap(habit->logs.findByProfileIdAndHabitIdOrderByDateAsc(profileId,habit.id()).stream()).filter(log->!log.date().isBefore(from)&&!log.date().isAfter(to)).sorted(java.util.Comparator.comparing(HabitLogDocument::date)).toList();}
    public HabitLogDocument saveLog(HabitLogDocument log){return logs.save(log);}
    public void deleteLog(String profileId,String habitId,LocalDate date){require(profileId,habitId);logs.findByProfileIdAndHabitIdOrderByDateAsc(profileId,habitId).stream().filter(l->l.date().equals(date)).findFirst().ifPresent(l->logs.deleteById(l.id()));}
}
