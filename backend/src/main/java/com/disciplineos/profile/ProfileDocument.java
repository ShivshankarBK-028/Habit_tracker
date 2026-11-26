package com.disciplineos.profile;

import java.time.Instant;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("profiles")
public record ProfileDocument(@Id String id, @Indexed(unique = true) String name, String theme, Instant createdAt) {}
