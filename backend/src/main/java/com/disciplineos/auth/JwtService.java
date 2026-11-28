package com.disciplineos.auth;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
    private final SecretKey key;
    private final long lifetimeHours;
    public JwtService(@Value("${app.jwt.secret}") String secret, @Value("${app.jwt.lifetime-hours:12}") long lifetimeHours) {
        if (secret.getBytes(StandardCharsets.UTF_8).length < 32) throw new IllegalArgumentException("JWT_SECRET must contain at least 32 bytes");
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8)); this.lifetimeHours = lifetimeHours;
    }
    public String issue(UserAccount account) {
        Instant now = Instant.now();
        return Jwts.builder().subject(account.id()).claim("username", account.username()).issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(lifetimeHours * 3600))).signWith(key).compact();
    }
    public String subject(String token) { return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload().getSubject(); }
}
