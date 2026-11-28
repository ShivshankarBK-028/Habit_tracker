package com.disciplineos.auth;

import com.disciplineos.profile.ProfileRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserAccountRepository accounts; private final PasswordEncoder passwords; private final JwtService jwt; private final ProfileRepository profiles;
    public AuthController(UserAccountRepository accounts,PasswordEncoder passwords,JwtService jwt,ProfileRepository profiles){this.accounts=accounts;this.passwords=passwords;this.jwt=jwt;this.profiles=profiles;}
    public record LoginInput(@NotBlank @Size(max=40) String username,@NotBlank @Size(max=200) String password){}
    public record UserView(String id,String username,String profileId,String profileName,String timezone,boolean admin){}
    public record LoginOutput(String token,UserView user){}
    @PostMapping("/login") public LoginOutput login(@Valid @RequestBody LoginInput input){
        var account=accounts.findByUsernameIgnoreCase(input.username().trim()).orElse(null);
        if(account==null||!passwords.matches(input.password(),account.passwordHash()))throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Username or password is incorrect");
        return new LoginOutput(jwt.issue(account),view(account));
    }
    @GetMapping("/me") public UserView me(Authentication authentication){return view((UserAccount)authentication.getPrincipal());}
    private UserView view(UserAccount a){var p=profiles.findById(a.profileId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Account profile is missing"));return new UserView(a.id(),a.username(),a.profileId(),p.name(),a.timezone(),a.admin());}
}
