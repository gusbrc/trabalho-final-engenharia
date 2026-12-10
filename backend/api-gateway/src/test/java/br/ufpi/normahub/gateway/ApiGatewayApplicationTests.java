package br.ufpi.normahub.gateway;

import java.io.IOException;
import java.io.OutputStream;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.concurrent.atomic.AtomicReference;
import javax.crypto.spec.SecretKeySpec;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import com.sun.net.httpserver.HttpServer;

import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.reactive.server.WebTestClient;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class ApiGatewayApplicationTests {

    private static final String SEGREDO =
        "chave-exclusivamente-ficticia-para-testes-normahub-2026";

    private static final String ORIGEM_FRONTEND = "http://localhost:5173";

    private static final AtomicReference<String> caminhoRecebido =
        new AtomicReference<>();

    private static final AtomicReference<String> authorizationRecebido =
        new AtomicReference<>();

    // Substitui usuarios-service e notificacoes-service nos testes.
    private static final HttpServer servicoSimulado = iniciarServicoSimulado();

    @Autowired
    private WebTestClient cliente;

    private static HttpServer iniciarServicoSimulado() {
        try {
            HttpServer servidor = HttpServer.create(
                new InetSocketAddress("127.0.0.1", 0), 0
            );

            servidor.createContext("/", troca -> {
                caminhoRecebido.set(troca.getRequestURI().getPath());
                authorizationRecebido.set(
                    troca.getRequestHeaders().getFirst("Authorization")
                );

                byte[] corpo = "{\"ok\":true}"
                    .getBytes(StandardCharsets.UTF_8);

                troca.getResponseHeaders()
                    .set("Content-Type", "application/json");
                troca.sendResponseHeaders(200, corpo.length);

                try (OutputStream saida = troca.getResponseBody()) {
                    saida.write(corpo);
                }
            });

            servidor.start();
            return servidor;

        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    @DynamicPropertySource
    static void registrarServicos(DynamicPropertyRegistry registro) {

        String uri = "http://127.0.0.1:"
            + servicoSimulado.getAddress().getPort();

        registro.add(
            "spring.cloud.discovery.client.simple.instances[usuarios-service][0].uri",
            () -> uri
        );
        registro.add(
            "spring.cloud.discovery.client.simple.instances[notificacoes-service][0].uri",
            () -> uri
        );
    }

    @AfterAll
    static void encerrarServicoSimulado() {
        servicoSimulado.stop(0);
    }

    @BeforeEach
    void limpar() {
        caminhoRecebido.set(null);
        authorizationRecebido.set(null);
    }

    private String gerarToken(String segredo, Instant expiracao,
                              String perfil) {

        JwtEncoder encoder = new NimbusJwtEncoder(
            new ImmutableSecret<>(new SecretKeySpec(
                segredo.getBytes(StandardCharsets.UTF_8),
                "HmacSHA256"
            ))
        );

        JwtClaimsSet claims = JwtClaimsSet.builder()
            .subject("admin@normahub.com")
            .issuedAt(expiracao.minusSeconds(3600))
            .expiresAt(expiracao)
            .claim("userId", 1L)
            .claim("perfil", perfil)
            .build();

        return encoder.encode(JwtEncoderParameters.from(
            JwsHeader.with(MacAlgorithm.HS256).build(), claims
        )).getTokenValue();
    }

    private String tokenValido() {
        return gerarToken(
            SEGREDO, Instant.now().plusSeconds(3600), "ADMINISTRADOR"
        );
    }

    @Test
    void loginEhPublicoERoteadoParaUsuarios() {

        cliente.post().uri("/api/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .bodyValue("{\"email\":\"admin@normahub.com\",\"senha\":\"x\"}")
            .exchange()
            .expectStatus().isOk();

        assertEquals("/api/auth/login", caminhoRecebido.get());
    }

    @Test
    void tokenValidoEhRepassadoComCaminhoPreservado() {

        String token = tokenValido();

        cliente.get().uri("/api/notificacoes/5")
            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
            .exchange()
            .expectStatus().isOk();

        assertEquals("/api/notificacoes/5", caminhoRecebido.get());
        assertEquals("Bearer " + token, authorizationRecebido.get());
    }

    @Test
    void rotaDeUnidadesSemBarraFinalEhRoteada() {

        cliente.get().uri("/api/unidades")
            .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenValido())
            .exchange()
            .expectStatus().isOk();

        assertEquals("/api/unidades", caminhoRecebido.get());
    }

    @Test
    void semTokenRetorna401SemChegarAoServico() {

        cliente.get().uri("/api/unidades")
            .exchange()
            .expectStatus().isUnauthorized()
            .expectBody()
            .jsonPath("$.status").isEqualTo(401);

        assertNull(caminhoRecebido.get());
    }

    @Test
    void tokenAssinadoComOutraChaveRetorna401() {

        String token = gerarToken(
            "outra-chave-ficticia-com-mais-de-32-bytes",
            Instant.now().plusSeconds(3600),
            "ADMINISTRADOR"
        );

        cliente.get().uri("/api/notificacoes")
            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
            .exchange()
            .expectStatus().isUnauthorized();

        assertNull(caminhoRecebido.get());
    }

    @Test
    void tokenExpiradoRetorna401() {

        String token = gerarToken(
            SEGREDO, Instant.now().minusSeconds(3600), "ADMINISTRADOR"
        );

        cliente.get().uri("/api/notificacoes")
            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
            .exchange()
            .expectStatus().isUnauthorized();

        assertNull(caminhoRecebido.get());
    }

    @Test
    void tokenComPerfilDesconhecidoRetorna401() {

        String token = gerarToken(
            SEGREDO, Instant.now().plusSeconds(3600), "SINDICO"
        );

        cliente.get().uri("/api/notificacoes")
            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
            .exchange()
            .expectStatus().isUnauthorized();

        assertNull(caminhoRecebido.get());
    }

    @Test
    void rotaNaoMapeadaEhNegada() {

        cliente.get().uri("/api/usuarios")
            .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenValido())
            .exchange()
            .expectStatus().isForbidden();

        assertNull(caminhoRecebido.get());
    }

    @Test
    void endpointsInternosNaoSaoExpostos() {

        cliente.get().uri("/actuator/env")
            .exchange()
            .expectStatus().isUnauthorized();
    }

    @Test
    void healthEhPublico() {

        cliente.get().uri("/actuator/health")
            .exchange()
            .expectStatus().isOk();
    }

    @Test
    void preflightDoFrontendEhAceito() {

        cliente.options().uri("/api/notificacoes/1/contestacao")
            .header(HttpHeaders.ORIGIN, ORIGEM_FRONTEND)
            .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "PATCH")
            .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS,
                "authorization,content-type")
            .exchange()
            .expectStatus().isOk()
            .expectHeader().valueEquals(
                HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, ORIGEM_FRONTEND)
            .expectHeader().value(
                HttpHeaders.ACCESS_CONTROL_ALLOW_METHODS,
                metodos -> assertTrue(metodos.contains("PATCH")));

        assertNull(caminhoRecebido.get());
    }

    @Test
    void preflightDeOrigemDesconhecidaEhRecusado() {

        cliente.options().uri("/api/notificacoes")
            .header(HttpHeaders.ORIGIN, "http://origem-desconhecida.com")
            .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
            .exchange()
            .expectStatus().isForbidden();
    }

    @Test
    void respostaRoteadaIncluiCabecalhoCors() {

        cliente.get().uri("/api/notificacoes")
            .header(HttpHeaders.ORIGIN, ORIGEM_FRONTEND)
            .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenValido())
            .exchange()
            .expectStatus().isOk()
            .expectHeader().valueEquals(
                HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, ORIGEM_FRONTEND);
    }
}
