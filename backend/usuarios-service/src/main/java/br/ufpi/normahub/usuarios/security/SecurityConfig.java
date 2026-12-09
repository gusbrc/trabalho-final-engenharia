package br.ufpi.normahub.usuarios.security;

import java.nio.charset.StandardCharsets;
import java.util.List;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import com.nimbusds.jose.jwk.source.ImmutableSecret;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecretKey chaveJwt(@Value("${jwt.secret}") String secret) {

        byte[] chave = secret.getBytes(StandardCharsets.UTF_8);

        if (chave.length < 32) {
            throw new IllegalArgumentException(
                "JWT_SECRET deve possuir pelo menos 32 bytes."
            );
        }

        return new SecretKeySpec(chave, "HmacSHA256");
    }

    @Bean
    public JwtEncoder jwtEncoder(SecretKey chaveJwt) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(chaveJwt));
    }

    @Bean
    public JwtDecoder jwtDecoder(SecretKey chaveJwt) {

        NimbusJwtDecoder decoder = NimbusJwtDecoder
            .withSecretKey(chaveJwt)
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
    public JwtAuthenticationConverter jwtAuthenticationConverter() {

        JwtAuthenticationConverter converter =
            new JwtAuthenticationConverter();

        converter.setJwtGrantedAuthoritiesConverter(jwt -> {
            String perfil = jwt.getClaimAsString("perfil");

            if ("ADMINISTRADOR".equals(perfil)
                    || "PROPRIETARIO".equals(perfil)) {

                return List.of(
                    new SimpleGrantedAuthority("ROLE_" + perfil)
                );
            }

            return List.of();
        });

        return converter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationConverter converter) throws Exception {

        http
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(
                    HttpMethod.POST, "/api/auth/login"
                ).permitAll()
                .requestMatchers(
                    "/actuator/health",
                    "/actuator/health/**"
                ).permitAll()
                .requestMatchers(
                    "/api/unidades",
                    "/api/unidades/**"
                ).hasAnyRole("ADMINISTRADOR", "PROPRIETARIO")
                .anyRequest().denyAll()
            )
            .oauth2ResourceServer(oauth -> oauth
                .jwt(jwt -> jwt
                    .jwtAuthenticationConverter(converter)
                )
            )
            .exceptionHandling(errors -> errors
                .authenticationEntryPoint((request, response, ex) -> {
                    response.setStatus(401);
                    response.setContentType(
                        "application/json;charset=UTF-8"
                    );
                    response.setHeader("WWW-Authenticate", "Bearer");
                    response.getWriter().write(
                        "{\"status\":401,\"mensagem\":\"Token ausente ou invalido.\"}"
                    );
                })
                .accessDeniedHandler((request, response, ex) -> {
                    response.setStatus(403);
                    response.setContentType(
                        "application/json;charset=UTF-8"
                    );
                    response.getWriter().write(
                        "{\"status\":403,\"mensagem\":\"Acesso nao autorizado.\"}"
                    );
                })
            );

        return http.build();
    }
}
