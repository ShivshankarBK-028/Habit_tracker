package com.disciplineos.profile;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/profiles")
public class ProfileController {
    private final ProfileService profiles;
    public ProfileController(ProfileService p) { profiles=p; }
    public record ProfileInput(@NotBlank @Size(max = 40) String name, String theme) {}
    public record ProfileOutput(String id,String name,String theme,java.time.Instant createdAt) {}
    @GetMapping public List<ProfileOutput> list(Authentication authentication) { var account=(com.disciplineos.auth.UserAccount)authentication.getPrincipal(); return List.of(out(profiles.require(account.profileId()))); }
    @PostMapping @ResponseStatus(HttpStatus.FORBIDDEN) public void create() { throw new org.springframework.web.server.ResponseStatusException(HttpStatus.FORBIDDEN,"Accounts and profiles are created by the administrator"); }
    @GetMapping("/{id}") public ProfileOutput get(@PathVariable String id) { return out(profiles.require(id)); }
    @PutMapping("/{id}") public ProfileOutput update(@PathVariable String id, @Valid @RequestBody ProfileInput input) { return out(profiles.update(id,input.name(),input.theme())); }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.FORBIDDEN) public void delete(@PathVariable String id) { throw new org.springframework.web.server.ResponseStatusException(HttpStatus.FORBIDDEN,"Profile deletion is disabled to preserve account data"); }
    private static ProfileOutput out(ProfileDocument p){return new ProfileOutput(p.id(),p.name(),p.theme(),p.createdAt());}
}
