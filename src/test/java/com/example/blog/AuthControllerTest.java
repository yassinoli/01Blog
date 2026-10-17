package com.example.blog;

import com.example.blog.dto.LoginRequest;
import com.example.blog.dto.RegisterRequest;
import com.example.blog.repository.UserRepository;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
class AuthControllerTest {

    private MockMvc mockMvc;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders
                .webAppContextSetup(context)
                .apply(springSecurity())
                .build();
        userRepository.deleteAll();
    }

    @Test
    void testRegisterSuccess() throws Exception {
        RegisterRequest request = RegisterRequest.builder()
                .username("john_doe")
                .email("john@example.com")
                .password("secret123")
                .fullName("John Doe")
                .bio("Student developer exploring Spring Boot")
                .build();

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isString())
                .andExpect(jsonPath("$.username").value("john_doe"))
                .andExpect(jsonPath("$.email").value("john@example.com"))
                .andExpect(jsonPath("$.fullName").value("John Doe"))
                .andExpect(jsonPath("$.role").value("ROLE_USER"));
    }

    @Test
    void testRegisterDuplicateUsername() throws Exception {
        RegisterRequest request1 = RegisterRequest.builder()
                .username("jane_doe")
                .email("jane@example.com")
                .password("secret123")
                .fullName("Jane Doe")
                .build();

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request1)))
                .andExpect(status().isCreated());

        RegisterRequest request2 = RegisterRequest.builder()
                .username("jane_doe")
                .email("jane_different@example.com")
                .password("secret123")
                .fullName("Jane Doe 2")
                .build();

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request2)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Username 'jane_doe' is already taken."));
    }

    @Test
    void testRegisterValidationFailureShortPassword() throws Exception {
        RegisterRequest request = RegisterRequest.builder()
                .username("short_pass_user")
                .email("user@example.com")
                .password("123") // Less than 6 characters
                .build();

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.password").exists());
    }

    @Test
    void testLoginSuccess() throws Exception {
        RegisterRequest registerReq = RegisterRequest.builder()
                .username("alice_test")
                .email("alice@example.com")
                .password("alicepassword123")
                .fullName("Alice")
                .build();

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerReq)))
                .andExpect(status().isCreated());

        LoginRequest loginReq = LoginRequest.builder()
                .usernameOrEmail("alice_test")
                .password("alicepassword123")
                .build();

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isString())
                .andExpect(jsonPath("$.username").value("alice_test"));
    }

    @Test
    void testLoginWithEmailCaseInsensitive() throws Exception {
        RegisterRequest registerReq = RegisterRequest.builder()
                .username("bob_test")
                .email("bob@example.com")
                .password("bobpassword123")
                .fullName("Bob Builder")
                .build();

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerReq)))
                .andExpect(status().isCreated());

        // Login with uppercase email
        LoginRequest loginReq = LoginRequest.builder()
                .usernameOrEmail("BOB@EXAMPLE.COM")
                .password("bobpassword123")
                .build();

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isString())
                .andExpect(jsonPath("$.username").value("bob_test"))
                .andExpect(jsonPath("$.email").value("bob@example.com"));
    }

    @Test
    void testLoginFailureWrongPassword() throws Exception {
        RegisterRequest registerReq = RegisterRequest.builder()
                .username("charlie_test")
                .email("charlie@example.com")
                .password("correctpassword")
                .fullName("Charlie")
                .build();

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerReq)))
                .andExpect(status().isCreated());

        LoginRequest loginReq = LoginRequest.builder()
                .usernameOrEmail("charlie_test")
                .password("wrongpassword")
                .build();

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginReq)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid username/email or password"));
    }

    @Test
    void testLoginFailureUserNotFound() throws Exception {
        LoginRequest loginReq = LoginRequest.builder()
                .usernameOrEmail("non_existent_user")
                .password("anyPassword123")
                .build();

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginReq)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testLoginFailureBannedUser() throws Exception {
        RegisterRequest registerReq = RegisterRequest.builder()
                .username("banned_user")
                .email("banned@example.com")
                .password("bannedpass123")
                .fullName("Banned User")
                .build();

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerReq)))
                .andExpect(status().isCreated());

        // Mark user as banned
        com.example.blog.entity.User user = userRepository.findByUsername("banned_user").orElseThrow();
        user.setBanned(true);
        userRepository.save(user);

        LoginRequest loginReq = LoginRequest.builder()
                .usernameOrEmail("banned_user")
                .password("bannedpass123")
                .build();

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginReq)))
                .andExpect(status().isForbidden());
    }

    @Test
    void testGetCurrentUserEndpoint() throws Exception {
        RegisterRequest registerReq = RegisterRequest.builder()
                .username("diana_test")
                .email("diana@example.com")
                .password("dianapassword123")
                .fullName("Diana Prince")
                .bio("Hero and developer")
                .build();

        String registerResponse = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerReq)))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();

        tools.jackson.databind.JsonNode rootNode = objectMapper.readTree(registerResponse);
        String token = rootNode.get("token").asText();

        // Access /api/auth/me with Bearer token
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("diana_test"))
                .andExpect(jsonPath("$.email").value("diana@example.com"))
                .andExpect(jsonPath("$.fullName").value("Diana Prince"))
                .andExpect(jsonPath("$.bio").value("Hero and developer"));

        // Access /api/auth/me without token -> should fail with 401 Unauthorized
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }
}
