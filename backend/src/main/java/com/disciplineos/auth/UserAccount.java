package com.disciplineos.auth;

import java.time.Instant;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("users")
public record UserAccount(@Id String id, @Indexed(unique = true) String username, String passwordHash,
        @Indexed(unique = true) String profileId, String timezone, boolean admin, Instant createdAt) {}
