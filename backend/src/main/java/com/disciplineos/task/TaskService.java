package com.disciplineos.task;

import com.disciplineos.profile.ProfileService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class TaskService {
    private final TaskRepository tasks; private final ProfileService profiles;
    public TaskService(TaskRepository t,ProfileService p){tasks=t;profiles=p;}
    public List<TaskDocument> list(String profileId){profiles.require(profileId);return tasks.findByProfileId(profileId);}
    public TaskDocument require(String profileId,String taskId){profiles.require(profileId);return tasks.findByIdAndProfileId(taskId,profileId).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Task not found for this profile"));}
    public TaskDocument save(TaskDocument task){return tasks.save(task);}
    public void delete(String profileId,String taskId){require(profileId,taskId);tasks.deleteById(taskId);}
}
