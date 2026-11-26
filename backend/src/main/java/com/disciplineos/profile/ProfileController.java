package com.disciplineos.profile;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/profiles")
public class ProfileController {
    private final ProfileService profiles;
    public ProfileController(ProfileService p) { profiles=p; }
    public record ProfileInput(@NotBlank @Size(max = 40) String name, String theme) {}
    public record ProfileOutput(String id,String name,String theme,java.time.Instant createdAt) {}
    @GetMapping public List<ProfileOutput> list() { return profiles.list().stream().map(ProfileController::out).toList(); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public ProfileOutput create(@Valid @RequestBody ProfileInput input) { return out(profiles.create(input.name(),input.theme())); }
    @GetMapping("/{id}") public ProfileOutput get(@PathVariable String id) { return out(profiles.require(id)); }
    @PutMapping("/{id}") public ProfileOutput update(@PathVariable String id, @Valid @RequestBody ProfileInput input) { return out(profiles.update(id,input.name(),input.theme())); }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(@PathVariable String id) { profiles.delete(id); }
    private static ProfileOutput out(ProfileDocument p){return new ProfileOutput(p.id(),p.name(),p.theme(),p.createdAt());}
}
