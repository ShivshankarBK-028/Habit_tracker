package com.disciplineos.auth;

import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface UserAccountRepository extends MongoRepository<UserAccount, String> {
    Optional<UserAccount> findByUsernameIgnoreCase(String username);
    boolean existsByProfileId(String profileId);
    boolean existsByAdminTrue();
}
