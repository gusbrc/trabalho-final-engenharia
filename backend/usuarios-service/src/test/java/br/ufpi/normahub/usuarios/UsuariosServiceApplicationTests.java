package br.ufpi.normahub.usuarios;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import javax.crypto.spec.SecretKeySpec;

import com.jayway.jsonpath.JsonPath;
import com.nimbusds.jose.jwk.source.ImmutableSecret;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.test.web.servlet.MockMvc;

import br.ufpi.normahub.usuarios.config.SeedRunner;
import br.ufpi.normahub.usuarios.entity.Usuario;
import br.ufpi.normahub.usuarios.repository.*;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class UsuariosServiceApplicationTests {

    private static final String SENHA = "senhaTeste123";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JwtDecoder jwtDecoder;

    @Autowired
    private JwtEncoder jwtEncoder;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private UsuarioRepository usuarios;

    @Autowired
    private UnidadeRepository unidades;

    @Autowired
    private SeedRunner seedRunner;

    private String login(String email) throws Exception {

        String corpo = mvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"%s","senha":"%s"}
                    """.formatted(email, SENHA)))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();

        return JsonPath.read(corpo, "$.token");
    }

    private String bearer(String token) {
        return "Bearer " + token;
    }

    private String gerarToken(JwtEncoder encoder, Instant emissao,
                              Instant expiracao, long userId,
                              String perfil) {

        JwtClaimsSet claims = JwtClaimsSet.builder()
            .subject("teste@normahub.com")
            .issuedAt(emissao)
            .expiresAt(expiracao)
            .claim("userId", userId)
            .claim("perfil", perfil)
            .build();

        return encoder.encode(JwtEncoderParameters.from(
            JwsHeader.with(MacAlgorithm.HS256).build(), claims
        )).getTokenValue();
    }

    @Test
    void contextoCarrega() {
    }

    @Test
    void loginAdministradorRetornaToken() throws Exception {

        mvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"admin@normahub.com","senha":"senhaTeste123"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andExpect(jsonPath("$.id").value(1))
            .andExpect(jsonPath("$.nome").value("Administrador"))
            .andExpect(jsonPath("$.perfil").value("ADMINISTRADOR"))
            .andExpect(jsonPath("$.senha").doesNotExist())
            .andExpect(jsonPath("$.senhaHash").doesNotExist());
    }

    @Test
    void loginProprietarioRetornaPerfil() throws Exception {

        mvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"joao@normahub.com","senha":"senhaTeste123"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(2))
            .andExpect(jsonPath("$.perfil").value("PROPRIETARIO"));
    }

    @Test
    void senhaIncorretaRetorna401() throws Exception {

        mvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"admin@normahub.com","senha":"senhaErrada"}
                    """))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.status").value(401))
            .andExpect(jsonPath("$.mensagem")
                .value("E-mail ou senha invalidos."));
    }

    @Test
    void emailInexistenteRetorna401() throws Exception {

        mvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"ninguem@normahub.com","senha":"senhaTeste123"}
                    """))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.mensagem")
                .value("E-mail ou senha invalidos."));
    }

    @Test
    void loginSemSenhaRetorna400() throws Exception {

        mvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"admin@normahub.com"}
                    """))
            .andExpect(status().isBadRequest());
    }

    @Test
    void senhasSaoArmazenadasComBcrypt() {

        Usuario admin = usuarios
            .findByEmailIgnoreCase("admin@normahub.com")
            .orElseThrow();

        assertTrue(admin.getSenhaHash().startsWith("$2"));
        assertNotEquals(SENHA, admin.getSenhaHash());
        assertTrue(passwordEncoder.matches(SENHA, admin.getSenhaHash()));
    }

    @Test
    void tokenContemClaimsAcordadas() throws Exception {

        Jwt jwt = jwtDecoder.decode(login("admin@normahub.com"));

        assertEquals("admin@normahub.com", jwt.getSubject());
        assertEquals(1L, Long.parseLong(
            String.valueOf((Object) jwt.getClaim("userId"))
        ));
        assertEquals("ADMINISTRADOR", jwt.getClaimAsString("perfil"));
        assertEquals(3600, Duration.between(
            jwt.getIssuedAt(), jwt.getExpiresAt()
        ).getSeconds());
    }

    @Test
    void tokenAdulteradoRetorna401() throws Exception {

        String[] partes = login("joao@normahub.com").split("\\.");

        String payload = new String(
            Base64.getUrlDecoder().decode(partes[1]),
            StandardCharsets.UTF_8
        ).replace("PROPRIETARIO", "ADMINISTRADOR");

        String adulterado = partes[0] + "."
            + Base64.getUrlEncoder().withoutPadding().encodeToString(
                payload.getBytes(StandardCharsets.UTF_8))
            + "." + partes[2];

        mvc.perform(get("/api/unidades")
                .header("Authorization", bearer(adulterado)))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void tokenAssinadoComOutraChaveRetorna401() throws Exception {

        JwtEncoder outroEmissor = new NimbusJwtEncoder(
            new ImmutableSecret<>(new SecretKeySpec(
                "outra-chave-ficticia-com-mais-de-32-bytes"
                    .getBytes(StandardCharsets.UTF_8),
                "HmacSHA256"
            ))
        );

        Instant agora = Instant.now();
        String token = gerarToken(
            outroEmissor, agora, agora.plusSeconds(3600),
            1L, "ADMINISTRADOR"
        );

        mvc.perform(get("/api/unidades")
                .header("Authorization", bearer(token)))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void tokenExpiradoRetorna401() throws Exception {

        Instant agora = Instant.now();
        String token = gerarToken(
            jwtEncoder,
            agora.minusSeconds(7200),
            agora.minusSeconds(3600),
            1L, "ADMINISTRADOR"
        );

        mvc.perform(get("/api/unidades")
                .header("Authorization", bearer(token)))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void semTokenRetorna401() throws Exception {

        mvc.perform(get("/api/unidades"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void administradorListaTodasAsUnidades() throws Exception {

        mvc.perform(get("/api/unidades")
                .header("Authorization",
                    bearer(login("admin@normahub.com"))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(4)))
            .andExpect(jsonPath("$[0].numero").value("101"))
            .andExpect(jsonPath("$[0].bloco").value("A"))
            .andExpect(jsonPath("$[0].proprietarioId").value(2));
    }

    @Test
    void proprietarioListaSomenteSuasUnidades() throws Exception {

        mvc.perform(get("/api/unidades")
                .header("Authorization",
                    bearer(login("joao@normahub.com"))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)))
            .andExpect(jsonPath("$[*].proprietarioId",
                everyItem(is(2))));

        mvc.perform(get("/api/unidades")
                .header("Authorization",
                    bearer(login("maria@normahub.com"))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)))
            .andExpect(jsonPath("$[*].proprietarioId",
                everyItem(is(3))));
    }

    @Test
    void administradorConsultaQualquerUnidade() throws Exception {

        mvc.perform(get("/api/unidades/{id}", 3)
                .header("Authorization",
                    bearer(login("admin@normahub.com"))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(3))
            .andExpect(jsonPath("$.numero").value("201"))
            .andExpect(jsonPath("$.proprietarioId").value(3));
    }

    @Test
    void proprietarioConsultaPropriaUnidade() throws Exception {

        mvc.perform(get("/api/unidades/{id}", 1)
                .header("Authorization",
                    bearer(login("joao@normahub.com"))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.proprietarioId").value(2));
    }

    @Test
    void proprietarioNaoConsultaUnidadeAlheia() throws Exception {

        mvc.perform(get("/api/unidades/{id}", 3)
                .header("Authorization",
                    bearer(login("joao@normahub.com"))))
            .andExpect(status().isForbidden());
    }

    @Test
    void unidadeInexistenteRetorna404() throws Exception {

        mvc.perform(get("/api/unidades/{id}", 999)
                .header("Authorization",
                    bearer(login("admin@normahub.com"))))
            .andExpect(status().isNotFound());
    }

    @Test
    void idInvalidoRetorna400() throws Exception {

        mvc.perform(get("/api/unidades/abc")
                .header("Authorization",
                    bearer(login("admin@normahub.com"))))
            .andExpect(status().isBadRequest());
    }

    @Test
    void rotaNaoMapeadaENegada() throws Exception {

        mvc.perform(get("/api/usuarios")
                .header("Authorization",
                    bearer(login("admin@normahub.com"))))
            .andExpect(status().isForbidden());
    }

    @Test
    void seedNaoDuplicaRegistros() {

        seedRunner.run();
        seedRunner.run();

        assertEquals(3, usuarios.count());
        assertEquals(4, unidades.count());
    }
}
