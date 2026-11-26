package com.disciplineos.profile;

import com.disciplineos.habit.HabitLogRepository;
import com.disciplineos.habit.HabitRepository;
import com.disciplineos.task.TaskRepository;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProfileService {
    private final ProfileRepository profiles; private final HabitRepository habits; private final HabitLogRepository logs; private final TaskRepository tasks;
    public ProfileService(ProfileRepository p,HabitRepository h,HabitLogRepository l,TaskRepository t){profiles=p;habits=h;logs=l;tasks=t;}
    public List<ProfileDocument> list(){return profiles.findAll();}
    public ProfileDocument create(String name,String theme){return profiles.save(new ProfileDocument(null,name.trim(),normalizeTheme(theme),Instant.now()));}
    public ProfileDocument require(String id){return profiles.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Profile not found"));}
    public ProfileDocument update(String id,String name,String theme){var old=require(id);return profiles.save(new ProfileDocument(old.id(),name.trim(),normalizeTheme(theme),old.createdAt()));}
    public void delete(String id){require(id);logs.deleteByProfileId(id);tasks.deleteByProfileId(id);habits.findByProfileId(id).forEach(h->habits.deleteById(h.id()));profiles.deleteById(id);}
    private static String normalizeTheme(String value){return "light".equalsIgnoreCase(value)?"light":"dark";}
}
