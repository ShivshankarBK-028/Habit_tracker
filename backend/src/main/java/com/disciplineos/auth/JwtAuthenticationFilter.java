package com.disciplineos.auth;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final JwtService jwt; private final UserAccountRepository accounts;
    public JwtAuthenticationFilter(JwtService jwt, UserAccountRepository accounts) { this.jwt=jwt; this.accounts=accounts; }
    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain) throws ServletException, IOException {
        String header=request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) try {
            var account=accounts.findById(jwt.subject(header.substring(7))).orElse(null);
            if (account != null) SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(account,null,AuthorityUtils.createAuthorityList(account.admin()?"ROLE_ADMIN":"ROLE_USER")));
        } catch (RuntimeException ignored) { SecurityContextHolder.clearContext(); }
        var authentication=SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserAccount account) {
            String path=request.getRequestURI();
            if (path.startsWith("/api/profiles/")) {
                String segment=path.substring("/api/profiles/".length()).split("/",2)[0];
                if (!account.profileId().equals(URLDecoder.decode(segment,StandardCharsets.UTF_8))) {
                    response.sendError(HttpServletResponse.SC_FORBIDDEN,"A verified account may only access its own profile"); return;
                }
            }
        }
        chain.doFilter(request,response);
    }
}
