package com.disciplineos.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.disciplineos.profile.ProfileDocument;
import com.disciplineos.profile.ProfileRepository;
import java.time.Instant;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import com.fasterxml.jackson.databind.ObjectMapper;

@SpringBootTest(properties={"spring.data.mongodb.uri=mongodb://localhost:27017/disciplineos_integration_test","app.jwt.secret=test-secret-with-32-bytes-minimum-for-deterministic-tests"})
@AutoConfigureMockMvc
class AuthSecurityIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired MongoTemplate mongo;
    @Autowired ProfileRepository profiles;
    @Autowired UserAccountRepository accounts;
    @Autowired PasswordEncoder passwords;

    @AfterEach void cleanIsolatedDatabase(){mongo.getDb().drop();}

    @Test void loginIssuesJwtAndTheVerifiedAccountCanOnlyAccessItsOwnProfile() throws Exception {
        String suffix=java.util.UUID.randomUUID().toString();
        var profile=profiles.save(new ProfileDocument(null,"security-"+suffix,"dark",Instant.now()));
        var other=profiles.save(new ProfileDocument(null,"other-"+suffix,"dark",Instant.now()));
        var user=accounts.save(new UserAccount(null,"m"+suffix,passwords.encode("a-long-test-password"),profile.id(),"Asia/Kolkata",false,Instant.now()));
        org.assertj.core.api.Assertions.assertThat(user.passwordHash()).isNotEqualTo("a-long-test-password").startsWith("$2");

        var login=mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(java.util.Map.of("username",user.username(),"password","a-long-test-password"))))
                .andExpect(status().isOk()).andReturn();
        String token=json.readTree(login.getResponse().getContentAsString()).path("token").asText();
        mvc.perform(get("/api/profiles").header("Authorization","Bearer "+token))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$[0].id").value(profile.id()));
        mvc.perform(get("/api/profiles")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/profiles/"+profile.id()+"/habits").header("Authorization","Bearer "+token)).andExpect(status().isOk());
        mvc.perform(get("/api/profiles/"+other.id()+"/habits").header("Authorization","Bearer "+token)).andExpect(status().isForbidden());
        mvc.perform(get("/api/profiles/"+profile.id()+"/habits")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/chat/messages").header("Authorization","Bearer "+token).contentType(MediaType.APPLICATION_JSON).content("{\"message\":\"hello group\",\"username\":\"someone-else\"}"))
                .andExpect(status().isCreated()).andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.username").value(user.username()));
        mvc.perform(get("/api/chat/messages").header("Authorization","Bearer "+token))
                .andExpect(status().isOk()).andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$[0].message").value("hello group"));
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(java.util.Map.of("username",user.username(),"password","wrong-password"))))
                .andExpect(status().isUnauthorized());
    }
}
