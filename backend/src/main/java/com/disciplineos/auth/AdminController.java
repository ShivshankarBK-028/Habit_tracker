package com.disciplineos.auth;

import com.disciplineos.profile.ProfileRepository;
import com.disciplineos.profile.ProfileDocument;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final UserAccountRepository accounts; private final ProfileRepository profiles; private final PasswordEncoder passwords;
    public AdminController(UserAccountRepository accounts,ProfileRepository profiles,PasswordEncoder passwords){this.accounts=accounts;this.profiles=profiles;this.passwords=passwords;}
    public record CreateUserInput(@NotBlank @Size(max=40) String username,@NotBlank @Size(min=12,max=200) String password,String profileId,String timezone){}
    public record CreatedUser(String id,String username,String profileId,String profileName){}
    public record ExistingProfile(String id,String name,String theme){}
    @GetMapping("/profiles") public java.util.List<ExistingProfile> profiles(Authentication authentication) {
        if(!((UserAccount)authentication.getPrincipal()).admin())throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Administrator access required");
        var assigned=accounts.findAll().stream().map(UserAccount::profileId).collect(java.util.stream.Collectors.toSet());
        return profiles.findAll().stream().filter(p->!assigned.contains(p.id())).map(p->new ExistingProfile(p.id(),p.name(),p.theme())).toList();
    }
    @PostMapping("/users") public CreatedUser create(@Valid @RequestBody CreateUserInput input,Authentication authentication){
        if(!((UserAccount)authentication.getPrincipal()).admin())throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Administrator access required");
        String username=input.username().trim().toLowerCase(java.util.Locale.ROOT);
        if(accounts.findByUsernameIgnoreCase(username).isPresent())throw new ResponseStatusException(HttpStatus.CONFLICT,"Username already exists");
        String timezone=input.timezone()==null||input.timezone().isBlank()?"UTC":input.timezone().trim();
        try { java.time.ZoneId.of(timezone); } catch (java.time.DateTimeException e) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid timezone"); }
        var profile=input.profileId()==null||input.profileId().isBlank()
                ?profiles.findByNameIgnoreCase(username).orElseGet(()->profiles.save(new ProfileDocument(null,username,"dark",Instant.now())))
                :profiles.findById(input.profileId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Profile not found"));
        if(accounts.existsByProfileId(profile.id()))throw new ResponseStatusException(HttpStatus.CONFLICT,"This profile already has an account");
        var saved=accounts.save(new UserAccount(null,username,passwords.encode(input.password()),profile.id(),timezone,false,Instant.now()));
        return new CreatedUser(saved.id(),saved.username(),profile.id(),profile.name());
    }
}
