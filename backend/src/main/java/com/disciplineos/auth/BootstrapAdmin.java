package com.disciplineos.auth;

import com.disciplineos.profile.ProfileDocument;
import com.disciplineos.profile.ProfileRepository;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class BootstrapAdmin implements ApplicationRunner {
    private final UserAccountRepository accounts; private final ProfileRepository profiles; private final PasswordEncoder encoder;
    @Value("${BOOTSTRAP_ADMIN_USERNAME:}") private String username;
    @Value("${BOOTSTRAP_ADMIN_PASSWORD:}") private String password;
    public BootstrapAdmin(UserAccountRepository accounts,ProfileRepository profiles,PasswordEncoder encoder){this.accounts=accounts;this.profiles=profiles;this.encoder=encoder;}
    @Override public void run(ApplicationArguments args){
        if(username.isBlank()||password.isBlank()||accounts.existsByAdminTrue())return;
        if(password.length()<12)throw new IllegalStateException("BOOTSTRAP_ADMIN_PASSWORD must contain at least 12 characters");
        String normalized=username.trim().toLowerCase(java.util.Locale.ROOT);
        var old=accounts.findByUsernameIgnoreCase(normalized); if(old.isPresent())return;
        var profile=profiles.findByNameIgnoreCase(normalized).orElseGet(()->profiles.save(new ProfileDocument(null,username.trim(),"dark",Instant.now())));
        accounts.save(new UserAccount(null,normalized,encoder.encode(password),profile.id(),java.time.ZoneId.systemDefault().getId(),true,Instant.now()));
    }
}
