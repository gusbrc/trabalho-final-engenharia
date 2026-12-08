package br.ufpi.normahub.notificacoes.config;

import org.springframework.security.oauth2.jwt.Jwt;

public record UsuarioAutenticado(
    Long id,
    String perfil,
    String token
) {

    public static UsuarioAutenticado de(Jwt jwt) {

        Long id = Long.valueOf(
            String.valueOf((Object) jwt.getClaim("userId"))
        );

        return new UsuarioAutenticado(
            id,
            jwt.getClaimAsString("perfil"),
            jwt.getTokenValue()
        );
    }

    public boolean administrador() {
        return "ADMINISTRADOR".equals(perfil);
    }

    public boolean proprietario() {
        return "PROPRIETARIO".equals(perfil);
    }

    public String authorization() {
        return "Bearer " + token;
    }
}