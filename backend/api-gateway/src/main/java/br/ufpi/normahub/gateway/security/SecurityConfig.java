package br.ufpi.normahub.gateway.security;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.http.*;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.security.web.server.ServerAuthenticationEntryPoint;
import org.springframework.security.web.server.authorization.ServerAccessDeniedHandler;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsConfigurationSource;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;
import org.springframework.web.server.ServerWebExchange;

import reactor.core.publisher.Mono;

@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

    @Bean
    public SecurityWebFilterChain securityWebFilterChain(
            ServerHttpSecurity http) {

        ServerAuthenticationEntryPoint naoAutenticado =
            (exchange, ex) -> escrever(
                exchange,
                HttpStatus.UNAUTHORIZED,
                "Token ausente ou invalido."
            );

        ServerAccessDeniedHandler acessoNegado =
            (exchange, ex) -> escrever(
                exchange,
                HttpStatus.FORBIDDEN,
                "Acesso nao autorizado."
            );

        return http
            .csrf(ServerHttpSecurity.CsrfSpec::disable)
            .httpBasic(ServerHttpSecurity.HttpBasicSpec::disable)
            .formLogin(ServerHttpSecurity.FormLoginSpec::disable)
            .cors(Customizer.withDefaults())
            .authorizeExchange(auth -> auth
                .pathMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .pathMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
                .pathMatchers(
                    "/actuator/health",
                    "/actuator/health/**"
                ).permitAll()
                .pathMatchers(
                    "/api/unidades",
                    "/api/unidades/**",
                    "/api/notificacoes",
                    "/api/notificacoes/**"
                ).authenticated()
                .anyExchange().denyAll()
            )
            .oauth2ResourceServer(oauth -> oauth
                .authenticationEntryPoint(naoAutenticado)
                .accessDeniedHandler(acessoNegado)
                .jwt(Customizer.withDefaults())
            )
            .exceptionHandling(errors -> errors
                .authenticationEntryPoint(naoAutenticado)
                .accessDeniedHandler(acessoNegado)
            )
            .build();
    }

    @Bean
    public ReactiveJwtDecoder jwtDecoder(
            @Value("${jwt.secret}") String secret) {

        byte[] chave = secret.getBytes(StandardCharsets.UTF_8);

        if (chave.length < 32) {
            throw new IllegalArgumentException(
                "JWT_SECRET deve possuir pelo menos 32 bytes."
            );
        }

        NimbusReactiveJwtDecoder decoder = NimbusReactiveJwtDecoder
            .withSecretKey(new SecretKeySpec(chave, "HmacSHA256"))
            .macAlgorithm(MacAlgorithm.HS256)
            .build();

        OAuth2TokenValidator<Jwt> claimsValidator = jwt -> {
            try {
                long id = Long.parseLong(
                    String.valueOf((Object) jwt.getClaim("userId"))
                );

                String perfil = jwt.getClaimAsString("perfil");

                boolean valido = id > 0
                    && jwt.getExpiresAt() != null
                    && ("ADMINISTRADOR".equals(perfil)
                        || "PROPRIETARIO".equals(perfil));

                if (valido) {
                    return OAuth2TokenValidatorResult.success();
                }
            } catch (RuntimeException ex) {
                // Token com claims invalidas.
            }

            return OAuth2TokenValidatorResult.failure(
                new OAuth2Error(
                    "invalid_token",
                    "Claims obrigatorias invalidas.",
                    null
                )
            );
        };

        decoder.setJwtValidator(
            new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefault(),
                claimsValidator
            )
        );

        return decoder;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${cors.allowed-origins}") String origens) {

        CorsConfiguration config = new CorsConfiguration();

        config.setAllowedOrigins(
            Arrays.stream(origens.split(","))
                .map(String::trim)
                .filter(origem -> !origem.isEmpty())
                .toList()
        );
        config.setAllowedMethods(
            List.of("GET", "POST", "PATCH", "OPTIONS")
        );
        config.setAllowedHeaders(
            List.of("Authorization", "Content-Type")
        );
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
            new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);

        return source;
    }

    private Mono<Void> escrever(
            ServerWebExchange exchange,
            HttpStatus status,
            String mensagem) {

        ServerHttpResponse response = exchange.getResponse();
        response.setStatusCode(status);
        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);

        if (status == HttpStatus.UNAUTHORIZED) {
            response.getHeaders().set("WWW-Authenticate", "Bearer");
        }

        byte[] corpo = ("{\"status\":" + status.value()
            + ",\"mensagem\":\"" + mensagem + "\"}")
            .getBytes(StandardCharsets.UTF_8);

        return response.writeWith(
            Mono.just(response.bufferFactory().wrap(corpo))
        );
    }
}
